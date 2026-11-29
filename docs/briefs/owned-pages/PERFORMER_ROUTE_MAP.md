# The owned performer route: a map

Read-only architecture pass, 2026-09-05. Every claim about Stash is cited to
`C:\Users\ethork\Projects\stash-fork\ui\v2.5\src` (checkout `aee1331e`,
`latest_develop-80`) AND checked against the `v0.31.1` tag, because the
running Stash is **v0.31.1** (`{ version { version hash } }` on
127.0.0.1:9998 returns `v0.31.1 / 4de2351e`, built 2026-04-13). Where the two
differ by more than lint the difference is stated; where a line number is
given without a tag it is the same in both, or the tag's line is given in
brackets. Refract citations are to `refract.js` and `css/*` on `entity-pages`
(HEAD b231f66) and the reviews on `docs-reviews` (723f9ab).

Live plugin set that matters (`{ plugins { id version enabled } }`):
ascension 1.3.1, advancedRating 3.1.0, multiView 3.14.1, refract 1.24.0,
binge, forage, library-sorter, stashBatchSave/Search, urlSwitcher,
CommunityScriptsUILibrary, stash-tv, tagTaxonomy, undo_autotag, stats,
stats_enhancer, performerSource, performer_image_export. refract-cards is
installed but not in the enabled list.

---

## 1. Verdict

**A plugin can own `/performers/:id` on v0.31.1, but not through
`PluginApi.register.route`. It owns it by replacing the page component,
`PluginApi.patch.instead("PerformerPage", fn)`, and keeps Stash's loader,
URL scheme, query and providers.**

### Why `register.route("/performers/:id")` is dead on arrival

- `App.tsx:254-278` (v0.31.1: 253-276) renders the main router as one
  react-router v5 `<Switch>`. `<Route path="/performers" component={Performers} />`
  is at line 259 (258) and `<PluginRoutes />` at 276 (274), after every
  built-in route.
- The Switch is react-router 5.3.4
  (`node_modules/.pnpm/react-router@5.3.4_react@17.0.2/node_modules/react-router/cjs/react-router.js:862-897`).
  It walks its children in order and stops at the first match
  (`React.Children.forEach`, line 882: `if (match == null && ...)`). A child
  with no `path` matches unconditionally (`: context.match`, line 888).
- `/performers` is not `exact`, so it matches `/performers/1732` and every
  sub-path. The Switch never reaches `<PluginRoutes />` for any performer
  URL. (Aside: the `<Route component={PageNotFound} />` at 277 is equally
  unreachable, because `<PluginRoutes />` has no path and always matches.)
- `registerRoute` (`pluginApi.tsx:54-67`) only appends a `<Route>` to
  PluginRoutes' children through `before("PluginRoutes", ...)`. Inside
  `Performers.tsx:19-23` the nested Switch maps `/performers` (exact),
  `/performers/new`, `/performers/:id/:tab?` to `Performer`; nothing there is
  patchable.

So a plugin route at that path never mounts, on either tag, and there is no
"both match" case: the built-in always wins.

### The mechanism that works: replace the page component

- `Performer.tsx:236-238`: `const PerformerPage = PatchComponent("PerformerPage", ({ performer, tabKey }) => ...)`.
  Present at the same line in v0.31.1 (`git show v0.31.1:...Performer.tsx`
  line 236).
- `patch.tsx:109-118`: `PatchComponent` = `PatchFunction(name, fn)` +
  `RegisterComponent`. `PatchFunction` (87-105) is a Proxy on the function
  component: `before` fns rewrite args, `instead` fns run through
  `runInstead` (58-83) which calls `fns[0].apply(thisArg, args.concat(next()))`,
  and when there is only one instead fn, `next()` returns the ORIGINAL
  component function (line 71: `return targetFn`). `after` fns get the
  result.
- The `instead` fn therefore receives `(props, secondReactArg, next)`, with
  `props = { performer: PerformerDataFragment, tabKey?: TabKey }`
  (`Performer.tsx:54-57`). Refract already uses the pop-the-last-arg
  convention for `PluginSettings` (`refract.js:3008-3012`) and for
  `MainNavBar.UtilityItems` (`3107-3115`).
- What stays Stash's: `PerformerLoader` (`Performer.tsx:540-571`) still runs
  `useFindPerformer(id)` (`StashService.ts:334-337`, a plain
  `GQL.useFindPerformerQuery`), still shows the loading indicator and error
  message, still validates the `:tab` param and redirects bad tabs
  (554-563), still scrolls to top on mount (547). Our component renders
  inside `<ErrorBoundary><Suspense>` (`App.tsx:252-253`) and inside
  `ConfigurationProvider` (365), `LightboxProvider` (370), the Apollo and
  Intl providers, which is exactly why exported components such as
  `RatingSystem` (reads `useConfigurationContext`, `RatingSystem.tsx:25`;
  the hook throws outside the provider, `hooks/Config.tsx:13-17`) work here
  and why the settings panel had to be portalled in-tree (CLAUDE.md,
  Settings architecture).
- Plugin scripts run before any route renders: `PluginsLoader`
  (`App.tsx:358`, `plugins.tsx:124-142`) renders its children only once every
  enabled plugin's JS has loaded (136-141). So `refract.js` has executed,
  registered its `instead`, and applied its body classes before the first
  `PerformerPage` render. `instead` registration needs nothing loaded: it is
  keyed by name in `insteadFns` (`patch.tsx:23-28`) and read at call time.
- The one obstacle worth naming: `instead` is a chain, not a slot. If another
  plugin registers `instead("PerformerPage")` and never calls `next`, whoever
  registered first wins silently (`runInstead`, 58-83; plugin order is
  `requires`-sorted then server order, `plugins.tsx:15-58`). None of the 19
  enabled plugins does this today (grep of every enabled plugin's JS for
  `patch.instead(` finds only `PluginSettings`, and Refract's own three
  navbar/settings points). Risk 1 in section 9.

### The API surface, verified (pluginApi.tsx, identical on both tags except lint)

| Export | What it is | Lines |
|---|---|---|
| `PluginApi.React`, `ReactDOM` | React 17.0.2 (`node_modules/react/package.json`) | 70-71 |
| `PluginApi.GQL` | the whole generated module: every `*Document`, enum, AND every `use*Query` / `use*Mutation` hook (`pluginApi.d.ts`: `useFindPerformerQuery` 380, `usePerformerUpdateMutation` 509, `useConfigurationQuery` 329, `useListPerformerScrapersQuery` 473) | 72 |
| `libraries` | ReactRouterDOM 5.3.4, Bootstrap (react-bootstrap 1.6.8), Apollo (3.14.1: `gql`, `useQuery`, `useMutation`), Intl (react-intl, named `Intl`), FontAwesome x4, Mousetrap 1.6.5 + MousetrapPause, ReactSelect, ReactSlick. No react-helmet, no formik, no yup, no classnames | 73-86 |
| `register.route`, `register.component` | see above; `RegisterComponent` throws on a duplicate name in production (`patch.tsx:45-49`) | 87-92 |
| `loadableComponents` | lazy chunks a plugin page can force-load: `Performers`, `Scenes`, `SceneCard`, `PerformerCard`, `TagLink`, `PerformerSelect`, `LightboxComponent`, `ScenePlayer`, the scene detail panels | 93-157 |
| `components` | the registry every `PatchComponent` writes to (`patch.tsx:4`, 37-55). Full performer-relevant list in section 2 | 158 |
| `utils.StashService` | every hook and imperative query in `core/StashService.ts`: `useFindPerformer` 334, `queryFindPerformer` 339, `useFindPerformers` 345, `usePerformerUpdate` 1859 (with cache eviction 1863-1866), `usePerformerDestroy` 1880, `useListPerformerScrapers` 2365, `useScrapePerformerList` 2368, `queryScrapePerformer` 2381, `queryScrapePerformerURL` 2398, `mutateStashBoxBatchPerformerTag` 2478, `useConfiguration` 2573, `mutateReloadScrapers` 2631, `useConfigureUI` 2736, `useConfigureUISetting` 2741, `mutateMetadataAutoTag` 2930, plus `getClient` (advanced-rating uses it, `advanced-rating-ui.js:817-822`) | 159-164 |
| `utils.NavUtils`, `InteractiveUtils`, `loadComponents` | navigation helpers; `loadComponents` awaits chunks | 159-164 |
| `hooks` | `useLoadComponents`, `useSpriteInfo`, `useToast` (`hooks/Toast`), `useSettings` (the Settings PAGE context: `ISettingsContextState` at `Settings/context.tsx:27-59` with `ui`, `saveUI`, `apiKey`; it is the settings form's state, not a general config reader), `useInteractive`, `useLightbox` (`hooks/Lightbox/hooks.ts:6-9`), `useGalleryLightbox` | 165-173 |
| `patch.before / instead / after` | as above | 174-187 |
| `Event` | `StashEvent` (`hooks/event.ts`): `stash:location` is dispatched on every location change (`App.tsx:210-213`) | 188 |

**Configuration and the user's UI settings**: not through `useSettings`.
Use `PluginApi.utils.StashService.useConfiguration()` (2573, Apollo cached,
free after boot) and read `configuration.ui` (`abbreviateCounters`,
`ratingSystemOptions`, `enablePerformerBackgroundImage`, `showAllDetails`,
`compactExpandedDetails`, and Refract's own `ui.refract` map: live values seen
today include `refract.perfCardStyle`, `refract.pcHide*`, `refract.pcPills`,
`refract.cbStyle`, `refract.cbPills`, `refract.accent`, `refract.lightMode`)
and `configuration.interface.sfwContentMode`. `useConfigurationContext` itself
is not exported, but every exported component reads it internally, which is
fine because we render inside the provider.

---

## 2. Feature inventory of today's page

Legend: **reuse** = render Stash's exported component; **build** = Refract
renders it from data; **drop** = deliberately absent; **hand over** = render
Stash's original page for that state. "Exported" means the name exists in
`PluginApi.components` because the file wraps it in `PatchComponent`.

### 2a. Stash native (Performer.tsx:415-535)

| Element | Where | Exported? | Decision | Reason |
|---|---|---|---|---|
| Page `<title>` via Helmet | 417-419 | no (react-helmet not in `libraries`) | build (`document.title` in an effect) | one line; Stash's `useTitleProps` sets "Performers" above us anyway (`Performers.tsx:15`) |
| `BackgroundImage` (blurred page backdrop, gated on `ui.enablePerformerBackgroundImage`) | 422-425 | yes (`BackgroundImage`) | drop, replaced by the band's own backdrop | Refract already paints `.refract-ph-fill` from the portrait (`refract.js:9800-9830`); one backdrop, not two |
| `PerformerHeaderImage` = `HeaderImage` + `LightboxLink` + `DetailImage` | 216-234, 427-433 | yes (`PerformerHeaderImage`, `HeaderImage`, `LightboxLink`, `DetailImage`) | **KEPT, built**: `LightboxLink` reused | the image is the page card (2b); the lightbox on click is the one behaviour to keep (P6). Built by `docs/briefs/performer-inventory/BUILD_LOG.md`: PerformerCard's surface is a self-link, so a capture handler on the card slot forwards a pointer click on the picture to Stash's own `LightboxLink`, which also sits over the card as the keyboard's route to it. The handler tests the PICTURE and not merely the thumbnail section: GridCard wraps the image in the card's self-link, so a section-wide test also caught the keyboard's `Enter` on that anchor and opened the lightbox where the user asked to navigate (round 6 N3, fixed in `docs/briefs/performer-ship/BUILD_LOG.md`). The card's own link stays the first tab stop and its `Enter` navigates; the opener is a second, separately named stop. Measured on 257: 1 `.Lightbox`, 16 `[class*=Lightbox]`, the master `performer/257/image` at 1600 x 1480 in a 943 x 872 box, identical to the 1.24 page's, and Escape closes it |
| `DetailTitle` (name + disambiguation) | 436-440 | no | build | trivial; today's band already restyles it |
| `ExpandCollapseButton` + `collapsed` state (`showAllDetails`, `compactExpandedDetails`) | 252, 441-446 | no | drop | the band shows every read-out in the six-up grid; the collapse has no meaning in this composition. Two Stash UI settings stop applying on this page; say so in the setting's help text |
| `FavoriteIcon` | 449-451 | no (`FavoriteIcon.tsx:8-29`, plain FC) | build | a button, a heart path, `performerUpdate { favorite }` (376-387) |
| `ExternalLinkButtons` (brand icon dropdowns) | 452 | yes (`ExternalLinkButtons`, `ExternalLinksButton.tsx:65`) | reuse | Refract's brand-glow rules already target its classes (`08:950-1107`) |
| `AliasList` | 455 | no | build | today's chips + "all N" (`refract.js:9988-10040`) rebuilt from `alias_list` |
| `.quality-group` > `RatingSystem` | 456-462 | yes (`RatingSystem`, props `RatingSystem.tsx:11-19`) | reuse, inside a `.quality-group` div | advanced-rating and Ascension anchor on `.quality-group` (section 5); `onSetRating` -> `performerUpdate { rating100 }` (389-400) |
| `OCounterButton` (read-only here: no `onIncrement`) | 463-465 | no | build a readout | `o_counter` is a resolver over scenes (`graphql/schema/types/performer.graphql:50`), never mutated at performer level; the neon strip already shows it |
| `PerformerDetailsPanel` (the detail-group rows) | 467-473 | yes | build the read-out grid from data; optionally render Stash's panel hidden for plugin compatibility (section 5) | every value is in `PerformerDataFragment`; today's JS rewrites its DOM (colons, country short name, endpoint pills, tooltips, `refract.js:9832-9985`) which is exactly the tax being removed |
| `TagLink` (tags row) | DetailsPanel 44-46 | yes | reuse | hover popover + `linkType="performer"` behaviour is Stash's |
| `StashIDPill`, `CountryFlag`, `DetailItem` | DetailsPanel 8, 7, 6 | no | build | flag = `span.fi.fi-<cc>` from the flag-icons CSS Stash loads globally (Refract already does this for the chin chip, `refract.js:9300-9320`); the endpoint pill is a link to `endpoint/performers/stash_id` |
| `CustomFields` (collapse of `custom_fields`) | DetailsPanel 191-193 | yes (`CustomFields`, `CustomFields.tsx:59`) | reuse, as an island | Ascension's `ascen-stats.js` parses and replaces nodes INSIDE it (section 5); the 13_plugins "Ascension section" keys on its `.custom-field-<key>` classes |
| `PerformerEditPanel` | 474-482 | **no** (`PerformerEditPanel.tsx`: plain FC, formik + yup, 789 lines) | hand over (slice 1), build (slice 3) | see section 4, edit mode |
| `DetailsEditNavbar` (Edit / Delete+confirm / Auto Tag / Set image menu / custom buttons) | 484-511 | no | build the action bar | Edit toggles our mode; Delete = `usePerformerDestroy` (1880) + `AlertModal` (exported, `Alert.tsx:14`); Auto tag = `mutateMetadataAutoTag` (2930). **Set image draws nothing in view mode**, measured by `performer-more-actions`: `ImageInput` opens `if (!isEditing) return <div />;` and this page passes `onImageChange={() => {}}` with `isEditing={false}`, so the second child of the stock row is an empty `div` at 0 x 0. It belongs to edit mode, and Edit reaches it |
| Merge (`PerformerMergeModal`) | 290-315 | no (plain export, no `PatchComponent` on v0.31.1 **or** develop; `loadableComponents.Performers` is the route module, so there is no second door either) | **BUILT** as a menu item that hands over and presses Stash's own button | the dialog is 39 lines changed between tags and owning it is owning every bug in it forever (P4). `docs/briefs/performer-more-actions/BUILD_LOG.md`: the item sets a merge intent, the route hands the page over, polls for `#performer-page .detail-header .details-edit`, checks the label and clicks Stash's Merge, so Stash's dialog is on screen within 500ms and the user never sees a bare page. `useReturnFromDialog` (`.modal.show` appears then goes) brings the page back; measured over five round trips, band nodes constant at 427 with every plugin injection intact. A registered `PerformerMergeModal` is preferred and would open in place with no change to the bundle |
| `PerformerSubmitButton` (Stash-box draft) | 504 | no (`SubmitStashBoxDraft` is a loadable chunk, `pluginApi.tsx:107`, not a registered component) | **BUILT** as a menu item rendering Stash's own dialog in place | the loadable IS the door, and its props already carry `type: "scene" \| "performer"`, which is what Stash's own page passes. `pages/src/loadable.ts` (the scene bundle's loader, scene names removed) plus `useStashBoxes()` on the shared `useConfiguration`. No hand-over at any point: measured, `refract-owned-performer` stays on the body and `.detail-header` stays at 0. The item is absent with no Stash-box configured, which is what Stash's own button does |
| `CompressedPerformerDetailsPanel` (sticky strip after 50px scroll, `hooks/detailsPanel.ts:7-22`) | 517-519 | yes | drop | Refract hides it already (`08:1113`) |
| `PerformerTabs`: react-bootstrap `Tabs` (`mountOnEnter unmountOnExit`), `TabTitleCounter`, `useTabKey` | 78-206 | Tabs via `libraries.Bootstrap`; `TabTitleCounter` yes (`Tabs.tsx:7-21`); `useTabKey` no (24-59) | reuse Tabs + TabTitleCounter; rebuild `useTabKey` (35 lines: `history.replace(\`/performers/${id}/${tab}\`)`, "default" alias, default tab by counts 83-96) | URL contract `/performers/:id/:tab?` must survive, and the loader's tab validation (554-563) already does the redirect |
| The five sub-panels | 135-203 | yes: `PerformerScenesPanel`, `PerformerGalleriesPanel`, `PerformerImagesPanel`, `PerformerGroupsPanel`, `PerformerAppearsWithPanel` | reuse, unchanged | each is a 10-line wrapper over `FilteredSceneList` etc. (also exported: `FilteredSceneList` `SceneList.tsx:363`, `FilteredPerformerList`, `FilteredGalleryList`, `FilteredImageList`, `FilteredGroupList`) with `usePerformerFilterHook` (`core/performers.ts:8-48`) and a `View` key (`List/views.ts:18-22`) that scopes the saved filter state per tab. On develop the images panel also carries a "Set as performer image" operation (`PerformerImagesPanel.tsx:48-100`); on v0.31.1 it does not (the tag's file is the 23-line wrapper), which is one more reason to reuse the panel rather than copy it: the feature arrives with the Stash upgrade. `active` -> `alterQuery` (URL query string ownership) |
| Keybinds: `e` edit, `f` favourite, `,` collapse (324-334); `c`/`g`/`m` tabs (105-115); rating keys (`useRatingKeybinds`, not exported) | | Mousetrap via `libraries` | build `e`, `f`, `c`, `g`, `m`; rating keys later | P6: nothing that worked may stop |

### 2b. Refract injected today (refract.js; runs from `watchForReinjection`, 10587-10635, on every body mutation)

| Injection | Lines | Decision | Notes |
|---|---|---|---|
| `.refract-ph` band class, `.refract-ph-fill` (blur + veil), `--refract-ph-shot` | 9778-9830 | build (JSX) | backdrop URL is `performer.image_path` |
| colon strip, long-value tooltips, `Intl.DisplayNames` country, StashDB endpoint pill | 9832-9985 | build from data | none of this is DOM work once the grid is ours |
| alias chips + "all N" disclosure | 9988-10040 | build | |
| standing row: Scenes / Ranking / Active / "By rating" | 10043-10130, `REFRACT_PH_RANK_QUERY` 9160-9163, `refractPhStandingRank` 9526-9546 | build; rank source is a contract (section 5) | today the rank is regex-read off Ascension's badge text |
| the page card: `refractPhCard` / `refractPhBuildCard` (tier class via `applyCardTier` 11294, name banner + gender glyph, tier ribbon, chin with country + flag chip + neon strip), `--refract-ph-tier` published on `#performer-page` (`refractPhPublishTier` 9212-9225) | 9472-9525, 9227-9345 | build (JSX) with the SAME class anatomy | `16_playing_card.css` accepts `.refract-ph-card` beside `.performer-card` on 73 lines (16:65 comment, 16:2251); the customiser's body classes gate on those class names (section 6). `REFRACT_PH_CARD_QUERY` (9156-9157) is dropped: its six fields are all in the fragment we are handed |
| card/head hang measurement (`refractPhAnchorCard` 9411-9435, ResizeObserver 9436-9447) | | build as a component-local ResizeObserver, or dissolve with a grid | it exists because CSS cannot compare sibling heights; in an owned layout the band can be a grid whose rows are known |
| header-photo flip to the back photo (`applyPerformerBackControl` 7280+, `refract_back` custom field, `refractSetBackOverride` 7228-7242, `REFRACT_FLIP_QUERY` 7143-7149) | | **KEPT, built** (slice 2), custom-field contract kept | writes must stay `partial` (7212-7215). Built by `docs/briefs/performer-inventory/BUILD_LOG.md`: an always-visible "Show back photo" tab inside Stash's card element at the picture's right edge and mid-height, 27.9 x 41.4 at opacity 0.85 with a 44 x 44 target, turning the picture by handing `PerformerCard` a performer whose `image_path` is the back photo. The source rule is refract.js's own order (`refract_back` override, then `refract.cbSrc`, then the portrait) and the turn is refract.js's two-phase curve with the reduced-motion snap. The card's own dossier tab moves 44px down so both are reachable; the dossier face itself is unchanged |
| "Set image (back)..." beside Stash's "Set image..." in the edit toolbar | 7260+ | edit mode (section 4) | |
| edit form: `initPerformerEdit` (row slugs from label text, `REFRACT_PE_SECTIONS` 9561-9569, gender-conditional fields, crop guide, "Editing / Unsaved changes" state pill appended to `.details-edit`) | 9579-9750 | hand over (slice 1), own form (slice 3) | the save crash (`insertBefore`) lives here (9694-9704) |
| `integrateAscensionBadges` | 12038+, also from `applyCardElemClasses` 4058 | unchanged for cards; the page badge stays CSS-hidden | `13_plugins`: `#performer-page .refract-ph .quality-group .hon-battle-rank-badge { display:none }` (docs/ascension-integration.md, "Elsewhere") |
| advanced-rating chip integration (`.st-tier-chip` driving `.adv-rating-btn`, criteria-star mirroring) | 16370-16480 | that block is the scene panel's; on the performer page only `13_plugins` styles `.adv-rating-btn` (13:1636) | contract in section 5 |
| customiser `CARD_ELEMS` body classes (`refract-pc-hide-name/tier/country/stats/rank/score/back`) | 3361+, `applyCardElemClasses` 4050-4059 | honour by keeping the class anatomy | |

### 2c. Plugin-provided on this page today

| Plugin | Mechanism | What it needs |
|---|---|---|
| advanced-rating 3.1.0 | `stash:location` listener + polling (`advanced-rating-ui.js:679-684`), `urlPattern /\/performers\/(\d+)/` (176), `anchorSelector '.quality-group .rating-stars, .quality-group .rating-number'` (180), `insertAdjacentElement('afterend', triggerBtn)` (687-712), writes back through `StashService.getClient().cache.modify` (817-822) | a `.quality-group` containing Stash's `RatingSystem` (which renders `.rating-stars` or `.rating-number`), static React children in that group |
| Ascension 1.3.1 | badge injected after `.quality-group` (`ascension.js:2767-2768`, `id="hon-battle-rank-badge"` 2668); custom-field stats: `ascen-stats.js` force-opens `.custom-fields .collapse` (160-185) and REPLACES `.custom-field-hotornot_stats .TruncatedText` with a grid (192-215, `el.replaceWith(grid)` 213); floating navbar button on `/performers/\d+` (7842-7848, its own MutationObserver 7878-7890) | Stash's `CustomFields` markup (`.custom-fields`, `.collapse`, `.custom-field-<key>`, `.TruncatedText`); `.quality-group` |
| multiview 3.14.1 | `stash:location` only (`multiView.js:522`); injects into list toolbars (`mv-filter-add-btn`, 46) | the sub-lists are Stash's own `Filtered*List`, untouched |
| refract-cards | `.performer-card` only (`refract-cards.js:118, 812-814, 1465-1471`); never `#performer-page` | nothing; the page card is `.refract-ph-card`, not `.performer-card` |

---

## 3. Data contract

### What Stash fetches (and hands us)

`FindPerformer($id)` (`graphql/queries/performer.graphql:20-24`) returns
`...PerformerData` (`graphql/data/performer.graphql:1-45`), byte-identical on
both tags (`git diff v0.31.1 HEAD -- graphql/data/performer.graphql` is
empty):

```
id name disambiguation urls gender birthdate ethnicity country eye_color
height_cm measurements fake_tits penis_length circumcised career_start
career_end tattoos piercings alias_list favorite ignore_auto_tag image_path
scene_count image_count gallery_count group_count performer_count o_counter
tags { ...SlimTagData }  stash_ids { stash_id endpoint updated_at }
rating100 details death_date hair_color weight custom_fields
```

The owned page consumes `props.performer` and issues **no query of its own
for the band**. Every read-out today's JS scrapes from the DOM or re-queries
(`REFRACT_PH_CARD_QUERY`: `rating100 o_counter scene_count birthdate gender
country`) is already in this object. Mutations return `...PerformerData`
(`graphql/mutations/performer.graphql:7-11`), so Apollo normalises the
update and our props re-render without a refetch.

### What the owned page adds

| Query | When | Fields | Today |
|---|---|---|---|
| "By rating" rank: `above: findPerformers(filter:{per_page:0}, performer_filter:{rating100:{value:$v, modifier:GREATER_THAN}}){count}` + `rated: ... {value:0, GREATER_THAN}{count}` | on mount when `rating100 > 0` and no Ascension rank | two counts | same query (`refract.js:9160-9163`) |
| back photo (`REFRACT_FLIP_QUERY`, 7143-7149): `findPerformer { ...9 fields, custom_fields, tags }` + `findScenes(performers INCLUDES, per_page 9, sort rating DESC) { count scenes { id title rating100 paths { screenshot } } }` + `findImages(same) { count images { id paths { thumbnail } } }` | lazily on first flip | as today | same |

Net: one fewer round trip than the restyled page (the card query goes),
issued through `libraries.Apollo.useQuery(gql\`...\`)` so it shares the
client, auth and cache; `gqlWithVars` (XHR with the localStorage ApiKey,
`refract.js:4725-4790`) stays for the non-React parts of the theme.

### Mutations

| Action | Hook | Input | Cache |
|---|---|---|---|
| favourite, rating, image (front), custom fields | `StashService.usePerformerUpdate()` (1859-1867) | `PerformerUpdateInput` (`schema/types/performer.graphql:132-145`; `custom_fields: CustomFieldsInput` with `full / partial / remove`, `metadata.graphql:369-376`) | evicts `performerMutationImpactedTypeFields` and `...Queries` (1863-1866) so lists and counts refresh |
| `refract_back` override | the SAME hook with `custom_fields: { partial: { refract_back: "<json>" } }` or `{ remove: ["refract_back"] }` | | today's `refractSetBackOverride` uses raw XHR (7228-7242) and so never updates Apollo; the owned page must go through the hook or its own props go stale (risk 6) |
| delete | `usePerformerDestroy()` (1880) then `history` back or `/performers` (`Performer.tsx:356-365`) | | |
| auto tag | `mutateMetadataAutoTag({ performers: [id] })` (2930) | | toast via `hooks.useToast` |
| merge, submit draft | not owned in slices 1-2 (hand over) | | |

### Settings read

`configuration.ui.refract` is written by `refract.js` via
`configureUISetting(key:"refract")` over XHR (4813-4822), so Apollo's cached
`configuration` does not learn about a change until a reload. The owned page
must therefore NOT read the map from Apollo for anything the customiser can
change live; it reads body classes and localStorage (section 6).

---

## 4. Component tree

```
PerformerRoute (instead("PerformerPage"))                      ES5 + R.createElement, or a built bundle (risk 7)
 |- capability check: PluginApi.components has RatingSystem, CustomFields, TagLink,
 |     TabTitleCounter, ExternalLinkButtons, LightboxLink, the five Performer*Panel names,
 |     and flag refract.ownPerformerPage === "1"; else return React.createElement(next, props)
 |- RefractErrorBoundary (class component; on catch: log once, set session trip flag,
 |     remove body.refract-owned-performer, render React.createElement(next, props))
 |- body.refract-owned-performer (effect on mount/unmount)
 |- document.title (effect)
 |- <div id="performer-page" class="refract-pr">           id kept: 13_plugins, adv-rating urlPattern, Ascension's shouldShowButton all key on route/id, not on Stash's inner classes
     |- Band                                                own classes (.refract-pr-band ...), NOT .detail-header
     |   |- Backdrop (blur + veil from image_path)
     |   |- Card slot: PageCard
     |   |   |- LightboxLink (exported) > img                 click = lightbox, as Stash
     |   |   |- .refract-pc-name-banner (+ gender glyph)      same class names as today so 16_playing_card and the customiser gates apply
     |   |   |- .refract-pc-tier-label
     |   |   |- .refract-ph-chin > .stash-perf-country (+ .refract-flag-chip) + .stash-perf-stats (pills from refract.pcPills order)
     |   |   |- flip tab (.refract-card-flip-btn), back face = photo (slice 2)
     |   |   `- tier class refract-card-tier-* from rating100 (same thresholds as applyCardTier); publishes --refract-ph-tier on #performer-page
     |   `- Head
     |       |- Title row: name, disambiguation, FavouriteButton (build), ExternalLinkButtons (reuse)
     |       |- AliasChips (build)
     |       |- div.quality-group { RatingSystem (reuse) }     static single child; plugins append siblings
     |       |- StandingRow: Scenes | Ranking (Ascension) or By rating (query) | Active
     |       |- ReadoutGrid: six-up tiles from the fragment (gender, age, country+flag, ethnicity, hair, eyes, height, weight, measurements, fake tits, tattoos, piercings, career, details, tags via TagLink, stash ids as endpoint pills; penis/circumcised only when gender is male)
     |       |- CustomFieldsIsland: React.memo(CustomFields) keyed on JSON.stringify(custom_fields)   Ascension mutates inside; the 13_plugins "Ascension section" CSS keeps applying
     |       `- ActionBar: Edit | Auto tag | More actions (menu: Merge, Submit to Stash-Box) | plugin host | Delete (AlertModal)
     |- Tabs (Bootstrap.Tabs, mountOnEnter unmountOnExit) with TabTitleCounter (reuse), useTabKey rebuilt
     |   |- PerformerScenesPanel      (reuse)
     |   |- PerformerGalleriesPanel   (reuse)
     |   |- PerformerImagesPanel      (reuse; "Set as performer image" arrives with the next Stash, not in v0.31.1)
     |   |- PerformerGroupsPanel      (reuse)
     |   `- PerformerAppearsWithPanel (reuse)
     `- mode === "edit": React.createElement(next, props)      Stash's original PerformerPage, restyled by the existing refract-pe CSS/JS
```

**Sub-lists**: reuse Stash's list components, not a Refract grid. They own
the filter toolbar, saved per-view filters (`View.PerformerScenes` etc.),
selection and bulk edit, pagination, and the URL query string; the
GRID_REBUILD_PLAN's virtualised grid is a separate project that later plugs
into the same tab slot (its own Phase 1 already mounts on `/performers` only).
Nothing here forecloses it.

**Edit mode**, three options weighed:

1. *Own form.* Everything needed is reachable (`CountrySelect`, `DateInput`,
   `ImageInput`, `TagIDSelect`, `CustomFieldsInput` are exported;
   `queryScrapePerformer`, `queryScrapePerformerURL`, `useListPerformerScrapers`,
   `useScrapePerformerList`, `mutateReloadScrapers`, `mutateStashBoxBatchPerformerTag`
   are in `StashService`), but formik, yup, `ScrapeDialog`/`ScrapeDialogRow`,
   `PerformerScrapeModal`, `PerformerStashBoxModal`, `StashBoxIDSearchModal`
   are NOT exported. Owning the form means owning validation, the unsaved-
   changes `Prompt`, the scrape diff dialog and Stash-box search: P4's "own
   every bug in it forever". Slice 3, and only because the scrape-results
   dialog is already the most off-theme surface (audit D12) and has a brief.
2. *Stash's exported edit panel.* Does not exist (`PerformerEditPanel.tsx`
   has no `PatchComponent`; verified by grep on both tags).
3. *Hand over to Stash's page for edit.* Our component renders
   `React.createElement(next, props)` (as a child element, never by calling
   `next` inline: our hooks and the original's would interleave). The
   original mounts in view mode; the owned page then fires
   `libraries.Mousetrap.trigger("e")` (Mousetrap 1.6.5 has `trigger`;
   `Performer.tsx:325` binds `e` to `toggleEditing`). The existing
   `.refract-pe` restyle takes it from there because the body class is
   dropped during hand-over. Leaving edit (Save or Cancel) leaves Stash's
   page in view mode until the next navigation; the reviews already measured
   that page. **Slice 1 does this.**

**Scrape flow**: lives with edit mode; nothing on the view page scrapes.

---

## 5. Extension points the owned page offers (a contract)

1. **`div.quality-group` exists, contains exactly one React child
   (`RatingSystem`), and its React children never change.** Third parties may
   append siblings inside it (advanced-rating's trigger, Ascension's badge);
   Refract will never reconcile past them. This is the rule that killed the
   header on save (`refract.js:9694-9704`), written down as an invariant.
   **A hand-over does not break it.** Edit and the More actions door (now the
   menu's Merge item, `docs/briefs/performer-more-actions/BUILD_LOG.md`) used
   to unmount the whole band, which destroys every appended sibling; Advanced
   Rating re-injects only when `stash:location` reports a CHANGED pathname
   and a hand-over changes none, so its button stayed missing until the user
   navigated (629 nodes to 623, measured on 265, review round 3 finding 1).
   The band now stays mounted for the length of a hand-over and leaves the
   DOCUMENT instead: it renders through a portal into a container the route
   owns, and that container is lifted out of the page while Stash's is up.
   React's tree, its state and every injected node survive; nothing of ours
   answers a `document` query while we are handed over. Merely hiding the
   band with `display: none` was built first and is NOT sufficient, and the
   reason is a second contract worth knowing: **plugins here dedupe by
   asking the document whether their own node already exists** (Ascension's
   `#hon-battle-rank-badge`, performerSource's `#psrc-wrap`), and
   performerSource additionally takes the first `.details-edit` it finds,
   which is item 9's host. A hidden copy answers all three questions wrong
   and Stash's own header loses those controls for the length of the
   hand-over. Out of the document, every question gets its pre-Refract
   answer. The scene, studio, tag and group pages hand over the same way and
   should take the same answer.
2. **Stash's `CustomFields` is rendered, unmodified, with
   `values = performer.custom_fields`**, so `.custom-fields`, `.collapse`,
   `.custom-field-<key>` and `.TruncatedText` exist for `ascen-stats.js`. It is
   memoised on the JSON of `custom_fields`, so Ascension's `replaceWith` is not
   fought by a re-render until the data actually changes (and then Ascension
   re-parses, as it does today on Stash's page).
3. **Rank source**: the standing row reads the rank from Ascension's badge
   text as today (`/#\s*(\d+)\s*(?:of\s*([\d,]+))?/i`, `refract.js:10080-10100`)
   through a tiny effect that observes `.quality-group` childList only, and
   falls back to the "By rating" query. Reading `custom_fields.hotornot_stats`
   directly would be cleaner but its JSON shape is undocumented
   (`ascen-stats.js:46-50` parses it; ascension-integration.md item 3 asks
   Ascension to render its own section). Open item, not a blocker.
4. **`#performer-page` keeps its id** and the page keeps
   `/performers/:id/:tab?`, so advanced-rating's `urlPattern`, Ascension's
   `shouldShowButton`, and `setRouteClass` (`refract.js:5037-5050`,
   `body.stash-route-performers-<id>`) all keep working.
5. **Stash patch points the owned page still calls** (so third-party
   `before/after/instead` on them keep firing): `RatingSystem`, `CustomFields`,
   `TagLink`, `TabTitleCounter`, `ExternalLinkButtons`, `LightboxLink`,
   `PerformerScenesPanel`, `PerformerGalleriesPanel`, `PerformerImagesPanel`,
   `PerformerGroupsPanel`, `PerformerAppearsWithPanel`, and through them
   `FilteredSceneList` etc. **Not called**: `PerformerHeaderImage`,
   `PerformerDetailsPanel`, `PerformerDetailsPanel.DetailGroup`,
   `CompressedPerformerDetailsPanel`, `BackgroundImage`, `HeaderImage`. A plugin
   that patches those (DetailsTagsOverhaul and PerformerTagsOverhaul are the
   installed candidates; both disabled here, both DOM-based on inspection)
   loses its hook on this page. Mitigation: a setting "Also render Stash's
   details panel" that mounts `PerformerDetailsPanel` below the grid for
   plugins that need it.
6. **Body class `refract-owned-performer`** while mounted; plugins that want
   to know whether the band is Refract's can key on it.
7. **The card's class anatomy is stable**: `.refract-ph-card`,
   `.refract-pc-name-banner`, `.refract-pc-tier-label`, `.refract-ph-chin`,
   `.stash-perf-country`, `.refract-flag-chip`, `.stash-perf-stats`,
   `.refract-card-flip-btn`, `.refract-card-tier-<tier>`.
8. **A `refract:performer-page` CustomEvent** on `document` after mount and
   after every data change, `detail: { id, mode }`, replacing the mutation
   tick as the signal for anything of Refract's own that still needs to react
   (the mobile drawer, the Ascension badge parking).
9. **The action row ends in a `display: contents` host carrying
   `.details-edit`**, Stash's class for the edit row, placed before Delete.
   Plugins that append their controls to `.details-edit` (performerSource
   does) land in the row and wrap with it instead of floating. Added by the
   performer-fixes lane after the round 1 review found performerSource
   fixed at the top of the band.
10. **A `div.performer-head` with the name in a hidden `h2`**
   (`.refract-pr-plugin-head`, `Band.tsx`), its own row under the aliases
   (and under the actions where they take a row of their own), over the
   standing row. Header plugins find Stash's page by `.performer-head h2`
   and insert their rows after it; Performers Toolkit's line under the
   name and its at-a-glance row land here (forum #217). React renders
   nothing into it past the `h2`, and it draws nothing (no box, no
   section step) until something else puts a node in it. It moves
   nothing above it at any width. On standby it leaves the document with
   the band, so during a hand-over the plugin finds Stash's own header,
   and on the way back its nodes come back with the band (one
   `#pt-strip` in the document at every step, measured). Not provided:
   `.detail-group` or `.detail-container`, so a plugin that restyles
   Stash's facts or wants the header's side column still draws nothing
   here. One plugin-specific rule rides on it, in `css/13_plugins.css`:
   the toolkit's phone-only folded facts line is hidden in this box,
   because it repeated the read-out word for word.
11. **The userscript library's page event is repeated when Stash's page
   comes back.** Plugins on the 7dJx1qP library (the performer and tag
   image croppers) set up on `page:performer:any` / `page:tag:any`, which
   the library sends only on a URL change. A second Edit mounts a fresh
   Stash page at the same URL, so they drew nothing (forum #214).
   `pageEvent.ts` repeats the event once, on the library's own target,
   when Stash's page comes up at the same URL and in the same library
   navigation as a Stash page that has since gone away, and only if the
   library already sent that event for this navigation. A first Edit
   after any navigation sends nothing. Stash's `stash:location` is never
   re-fired: Refract and other plugins act on every one, so plugins on
   CommunityScriptsUILibrary's `PathElementListener` (which listens to
   it) are not covered.

---

## 6. Settings and the customiser

- **Flag**: `refract.ownPerformerPage`, `"0"` default, added to
  `REFRACT_SYNC_KEYS` so it mirrors to `configuration.ui.refract` like every
  other key (`refract.js:4795-4900`), surfaced in Settings > Interface >
  Refract (the portalled panel, `3042-3115`) as one switch in a "Preview"
  group with help text that names what changes (collapse and background-image
  settings no longer apply; edit uses Stash's form).
- **Mode gates the component reads from `document.body.classList`**, which
  `refract.js` has already applied before the first render (section 1):
  `refract-perf-layout-card` (playing-card style; without it the page card
  renders the plain portrait, as `refractPhCard` does at 9486-9497),
  `refract-pc-hide-*` (the `CARD_ELEMS` classes), `refract-lite`,
  `refract-light`, `refract-has-ascension`.
- **Value settings** (`refract.pcPills` order, `refract.pcCountryMode`) from
  localStorage, read once per render through a `useSyncExternalStore`-style
  subscription: `refract.js`'s `applyCardElemClasses` / `scheduleServerSync`
  gain one line dispatching `refract:settings` on `document`; the component
  subscribes and re-renders. No Apollo read for these (section 3).
- **The customiser itself changes nothing**: its preview renders Stash's real
  `PerformerCard` (CLAUDE.md), not the page card, and its body classes keep
  matching because the page card keeps the class anatomy (5.7). The only
  customiser change is the new flag row.
- `refract-cards` (the DEFAULT-theme companion) never touches
  `#performer-page`; no interaction.

---

## 7. Performance

**Removed on this route** (measured causes from CLAUDE.md, the reviews and the
source):

- `initPerformerHeader` + `initPerformerEdit` + `refractPhCard` +
  `applyPerformerBackControl` no longer run on every body mutation
  (`watchForReinjection` 10587-10635 runs its whole batch per tick;
  `runAll` 18242-18300 too). Each pass does ~20 `querySelectorAll` over the
  header, text-node rewrites, attribute writes and a ResizeObserver; each
  write can re-trigger the observer (the `refractOwnsBatch` guard at 10589
  exists because of that).
- The redundant `REFRACT_PH_CARD_QUERY` round trip.
- The paint flashes from injected scaffolds arriving after first paint
  (backdrop, chin, standing row, tiles relabelled in place).
- The `08_misc_mid.css` band + edit block, lines 7298-9752: 2,455 lines,
  264 rules, **230 `!important`**, 6 `:has()`, 10 `@media`, all pitched to beat
  Stash's `.detail-header` cascade and the `col-xl-9` Bootstrap grid (the
  75% plate, polish-review-2 F1, is a specificity fight). The owned page ships
  its own sheet against its own class names with no cascade to beat; the
  scene-page lesson (7.9, 7.20) says a fresh file with one rule per selector
  is the win, not the removal of `!important` for its own sake.
- No moved React nodes, no proxy buttons, no "appended, never inserted"
  discipline: the fiber owns everything.

**Added**: one React subtree (Stash was rendering a comparable one), one
Apollo query for the rank (already issued today), a 60-line ResizeObserver
only if the hang composition is kept, and `CustomFields`' collapse.

**Where virtualisation applies**: nowhere on the band; it is a fixed number
of nodes (the audit counted 19 controls, 13 tiles, 4 pills, 3 standing cells).
The sub-lists are Stash's paginated grids (40 per page default) and stay so;
the GRID_REBUILD_PLAN's Pixi grid is the virtualisation story and is
orthogonal.

**Measurement plan** (harness: `tools/measure/authproxy.js` on :9998 +
`probe.js`, per `tools/measure/README.md`; the release gate holds the shared
browser port now, so this runs after it):

1. Same three performers as the reviews (1732 sparse, 265 gold + Ascension,
   786 PERFECT + two Stash IDs), 1600x1000 and 390x844, dark and light, flag
   off then on, from a committed and deployed hash (CLAUDE.md measurement
   rule).
2. **Recalc cost**: the CLAUDE.md probe (set a dummy custom property on
   `documentElement`, read `offsetHeight`, x30, time it).
3. **Observer churn**: wrap `MutationObserver.prototype.observe` in the
   pre-script to count callback invocations and total handler time for 10 s
   after the page settles; today's page pays two observers' batches per tick.
4. **Node count** under `#performer-page` and total document nodes.
5. **Time to complete band**: poll for name banner + chin + 4 pills +
   standing cells + 13 tiles (the polish review's `nav2.js` already encodes
   this) from navigation start, for a cold load AND a grid > page > back
   client-side navigation.
6. **Flashes**: 20 screenshots at 100 ms over the first 2 s, diffed; count
   frames where the band's layout moves.
7. **Long tasks**: `PerformanceObserver({ entryTypes: ["longtask"] })` during
   the same navigation.
8. Parity: `inv.js` type-pair and radius inventories (audit 4.1, 4.2) must
   not regress; `focus.js` count of controls with a ring must not drop below
   today's 19 (audit D1 wants one ring on all; the owned page is where that
   ruling lands first).

---

## 8. Migration

1. **Registration** at boot in `refract.js` (ES5 IIFE, no build), guarded by
   `typeof PluginApi !== "undefined" && PluginApi.patch && PluginApi.React`:
   `PluginApi.patch.instead("PerformerPage", function () { var args = [].slice.call(arguments); var next = args.pop(); var props = args[0]; if (!ownedPerformerEnabled()) { return R.createElement(next, props); } return R.createElement(PerformerRoute, { performer: props.performer, tabKey: props.tabKey, next: next }); })`.
   The flag is read synchronously from localStorage on every render, so
   toggling takes effect on the next navigation with no reload.
2. **Switching the old path off** while owned:
   - the component adds `body.refract-owned-performer` on mount, removes it
     on unmount (and on hand-over to edit).
   - `initPerformerHeader`, `initPerformerEdit`, `applyPerformerBackControl`,
     `refractPhCard` early-return when that class is present (one line each;
     they already early-return on `.detail-header.edit`).
   - CSS: rules keyed on `.refract-ph` / `.refract-pe` / `.refract-ph-card`
     are inert by construction (the owned page never adds those classes to
     Stash's nodes). Rules keyed on Stash's selectors need the gate:
     `08:1113` (sticky hide), `08:1256-1340` (header image sizing),
     `13:1305` (custom-fields header hide, which SHOULD still apply and is
     keyed on `#performer-page`, so leave it), and anything in
     `03_cards.css:404-2257` / `10_pills_badges.css:30-143` that names
     `#performer-page` (31 and 9 hits: audit before shipping, per 10.1
     "hunt the old rules first"). `12_mobile.css` has zero rules keyed on
     `.detail-header`, `.performer-head` or `.refract-ph`; the owned sheet
     carries its own phone rules and gets audit D6 for free.
     `18_entity_pages.css` is scoped to studio/tag/group heads (18:35-37,
     59-60) and untouched.
   - The new sheet `19_performer_route.css` loads after 18 and before 14/16/17/15
     in `refract.yml` (14_light and 15_lite must still win for their tokens).
3. **Fallback**: the class error boundary renders Stash's original page and
   drops the body class, so the restyle path resumes on the next observer
   tick; a one-per-session console warning names the error. The capability
   check (section 4) refuses to take over at all when a required exported
   component is missing, which is the Stash-upgrade case.
4. **Rollout**: ships in the next version with the flag off; on for this
   install (the reviews' three performers are the acceptance set); the
   Discourse thread gets one line inviting people to try it; default flips
   only after a release with zero reports and after slice 2 (the flip)
   lands, because a default that loses the flip tab would violate P6.
5. **Deploy skew** (7.12): the flag, the body-class gate in JS, and the CSS
   gates ship in ONE deploy from one committed tree; the token rule (7.13)
   applies if the owned sheet introduces tokens.

---

## 9. Risks, ranked

| # | Risk | Evidence | Mitigation |
|---|---|---|---|
| 1 | Another plugin's `instead("PerformerPage")` that never calls `next` hides the owned page, or ours hides theirs, silently and order-dependent | `runInstead` chain semantics `patch.tsx:58-83`; order = `requires`-sort then server order `plugins.tsx:15-58` | always call `next` when off; log once when we take over; document in README; the capability check cannot detect this, so a dev-only console line "Refract owns /performers/:id" is the diagnostic |
| 2 | Stash renames or removes patch points and exported components (`PerformerPage`, the five panels, `RatingSystem`, `CustomFields`, `TagLink`, `TabTitleCounter`) | the plugin API is unversioned; between v0.31.1 and develop `pluginApi.tsx`/`patch.tsx`/`plugins.tsx` changed only by lint (diff read in full), `Performer.tsx` by 22 lines (tab-key fix), but that is luck, not a promise | capability check at boot after `useLoadComponents([loadableComponents.Performers])`; missing names = do not take over; the fallback path is the restyled page, which is what ships today |
| 3 | `PerformerData` fragment drift (a field removed or renamed) crashes a read-out | fragment identical across the two tags today | read every field defensively; the error boundary hands back to Stash |
| 4 | Foreign DOM mutation inside React-owned subtrees (advanced-rating's `insertAdjacentElement`, Ascension's `replaceWith`) hits reconciliation | the exact failure mode of the save crash, `refract.js:9694-9704` | contract 5.1 and 5.2: static single-child wrappers, memoised island; measure Edit > Cancel > Edit and a rating change with both plugins on (the reviews' 265) |
| 5 | Edit-mode parity if slice 3 owns the form | 789-line panel, formik/yup/scrape dialogs not exported; Stash changed `PerformerImagesPanel` by 66 lines between tags, `PerformerMergeDialog` by 39 | slice 1 hands over; slice 3 only after a measured need (the scrape-results brief) |
| 6 | Apollo cache staleness: Refract's XHR writes (`refract_back`, settings) bypass the cache the owned page renders from | `refractSetBackOverride` 7228-7242 vs `usePerformerUpdate`'s `update` 1863-1866 | route every performer mutation the owned page makes through `StashService.usePerformerUpdate`; settings read from body classes/localStorage |
| 7 | Authoring: React 17 from an ES5 IIFE with `R.createElement` (as the settings host does, `refract.js:3042-3115`) is verbose for a page this size; a build step (binge/desire precedent) breaks the "one file, no build" law (7.5) | | decide at slice 1 start; recommendation: a separate `src/performer-route/` built by Vite into one `performer-route.js` listed in `refract.yml` after `refract.js`, keeping `refract.js` untouched, mirroring GRID_REBUILD_PLAN Phase 1 option (b). This is an architecture change and needs the user's explicit yes |
| 8 | Stash's own `ErrorBoundary` (`App.tsx:252`, `ErrorBoundary.tsx:28-60`) shows "something went wrong" for the whole route on any thrown error, not Stash's page | | our own boundary, section 8.3 |
| 9 | Ecosystem breakage for plugins that patch `PerformerDetailsPanel` / `PerformerHeaderImage` | those points are not called by the owned page | the "also render Stash's details panel" setting; README note |
| 10 | Keybind and behaviour regressions (`e`, `f`, `,`, `c/g/m`, rating keys, lightbox, merge, submit draft, auto tag, delete confirm) | P6 | the slice-1 gate counts them |

---

## 10. Slice plan

**Slice 1: owned VIEW, flag off by default** (ship-able alone).
Registration + flag + capability check + error boundary; band with backdrop,
title row, alias chips, `.quality-group` + `RatingSystem`, standing row (rank
from badge text or query), read-out grid, `CustomFields` island, action bar
(Edit = hand over + `Mousetrap.trigger("e")`, Auto tag, Delete with
`AlertModal`, Merge/Submit behind a More actions menu: Submit renders
Stash's own loadable dialog in place, Merge hands over and presses
Stash's own button; `docs/briefs/performer-more-actions/BUILD_LOG.md`); page card front (tier, banner, ribbon,
chin, pills, flag chip, lightbox), no flip; tabs with the five reused panels;
keybinds `e f c g m`. Own stylesheet.
*Gate*: on 1732/265/786 at 1600 and 390, dark and light: every control the
reviews counted is present and reachable (19 in the band), advanced-rating's
trigger and Ascension's section render, zero console errors, Edit > Save and
Edit > Cancel round-trip with no React error, node count and observer-tick
time lower than the restyled page by the section 7 probes, `inv.js` type
pairs at or below the band's current 16.

**Slice 2: the flip and the rank.** Back photo (`REFRACT_FLIP_QUERY` via
Apollo), `refract_back` through `usePerformerUpdate`, "Set image (back)..."
moved into the owned action bar (its menu built from the same query),
`--refract-ph-tier` publication, "By rating" rank, customiser body classes
verified live, phone layout (audit D6 rows for the band). *Gate*: flip parity
with the grid card measured side by side; back-photo change reflected without
reload; default flip of the flag considered.

**Slice 3: own edit mode.** Form from exported inputs + `CustomFieldsInput`
+ `TagIDSelect`, the `REFRACT_PE_SECTIONS` layout as JSX, unsaved-changes
prompt (`ReactRouterDOM.Prompt`), scrape via `StashService` and a Refract
results dialog (the scrape-modal brief's board B). *Gate*: for each of the 26
fields, `performerUpdate` input from our form equals Stash's for the same
edits (diff the variables at the network layer); Stash-box search parity.

**Slice 4: the same band for studio, tag and group.** `StudioPage`
(`Studio.tsx:264`), `TagPage` (`Tag.tsx:286`), `GroupPage` (`Group.tsx:150`)
are `PatchComponent`s too; the band becomes one component with an entity
adapter, retiring `18_entity_pages.css`'s `:has()`-scoped rules. Then the
GRID_REBUILD virtual grid plugs into the tab slot. *Gate*: audit D2/D3/D4
seams between entity pages closed by construction (one component, one
vocabulary).
