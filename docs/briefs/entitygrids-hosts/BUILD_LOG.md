# entitygrids-hosts build log

The last thing the WebGL studio, tag, group, gallery and image grids did not
do that the theme's own DOM cards do: **the hover lists behind a card's
counts**. Plus one fade the entitygrids-tilt lane found and left, the rating
banner's, and one hover leak the popovers made ordinary to meet.

Branch `entitygrids-hosts`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridshosts`, based on
`entity-pages` at `bf47c93`, then merged with `entity-pages` at `ae4b67e` to
take grid-tilt-2's glare option. Only `grid-entities/` changed, plus this log
and its shots. `layout.ts` is shared and was not touched; neither was `css/`,
`refract.js` or anything under `grid/src`.

| commit | what |
|---|---|
| `6e93c51` | the ten hover lists, the rating banner's fade, the hover leak |
| `5d977f9` | merge `entity-pages`, and take the shared tilt's `glare` option and its `resize` |

## Environment

- **One dev plugin, `refract-zz-eghosts-dev`**, carrying
  `refract-entitygrids.js` alone. Its id sorts after `refract`, so Stash
  loads it first in descending id order and its `patch.instead` wins. No CSS
  dev plugin: this lane changed no stylesheet, and
  `grid-entities/dist/refract-entitygrids.css` is byte-identical to the
  committed copy at `bf47c93`, checked rather than assumed. Removed at the
  end of the lane; the theme's own deploy directory was never written and
  printed the same fingerprint, `9adb44f2c2e2`, on every run.
- **The hand-over is proved by SOURCE, not by order.** `pre-mine-wins.js`
  keeps the registration whose `patch.instead` stack names this lane's dev
  plugin and drops every other. Every run below reported

  ```
  dropped 5, kept 5
  ["refract-zz-eghosts-dev KEPT" x5, "unknown dropped" x5]
  ```

  one KEPT per patch point, so the copy under every number here is this
  lane's. ("unknown" is the theme's own copy: its URL carries no
  `refract-<lane>` token.) Three other lanes' dev plugins were live beside it
  throughout (`refract-zz-gridtilt2-dev`, `refract-zzz-sghosts-dev`,
  `refract-zzzz-gridback2-dev`); none registers on these five points.
- Probe port **9257**, `PROBE_LANE=entitygrids-hosts`, fresh copies of the
  CURRENT `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9257
  and nothing else, plus `tools/measure/entity/` beside them. No private
  probe feature: the pointer walks and the timed screenshot series are the
  shared `PROBE_ACTIONS`, the single hovers the shared `PROBE_HOVER`, the
  keyboard the shared `PROBE_KEYBOARD`, the accessible names the shared
  `PROBE_AX_SEL`, the conditions the shared `PROBE_MEDIA`, the widths the
  shared dimension argument and `PROBE_RESIZE`.
- Prescripts in order: `pre-mine-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, the fixture where a run needs one, the
  condition prescripts (`entity/pre-light.js`, `pre-lite.js`, `pre-rm.js`),
  then exactly one locked seed (`pre-webglEntityGrids-on.js` or `-off.js`).
  Every prescript ends with a semicolon.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the write guard on every run. The only body the guard swallowed on
  any run is stash-tv's own `ConfigurePlugin`, one per load.
- **Before and after both measured on the live instance, through the same
  door.** `swap.sh old|new` puts either build in the one dev plugin. `old` is
  the committed dist at `bf47c93`, fingerprint `31da665b43c3`, which is
  entitygrids-tilt's after; this lane's final build is `7ce28e0451b5`, and
  that is the hash the committed dist rebuilds to.

### The read-path fixture, and what it was NOT used for

Three of the ten lists cannot be measured against real records here, checked
by query rather than by eye: **studio tags** (2,406 studios, tag_count > 0 on
none), **gallery tags** (6,449 galleries, none) and **the group card**
entirely (one group, "fart", with no tags, no scenes and no containing
groups). Creating them means writing to the user's library, which this lane
may not do, so `pre-relfx.js` rewrites the GraphQL response in the browser
before Apollo caches it and hands Stash's own DOM card and the canvas card
the SAME record. Every injected object carries the whole of the fragment
Stash's own query asks for, so nothing is missing a field on either side.
It is the instrument entitygrids-tilt used for the studio logo, with a
different rule.

**The other seven lists are real and were measured unfixtured**: a gallery's
scenes (gallery 17718), a gallery's performers (364 galleries), an image's
tags (4,149 images), an image's performers (42,023), an image's galleries
(every image), and the tag card's absence of any list at all.

Nothing was written. After the last run the server holds 52 `refract.*` keys
and none of `webglEntityGrids`, any `own*` key or anything else this lane
seeded; `refract.pcPills`, `refract.liteMode`, `refract.lightMode`,
`refract.accent`, `refract.flourish`, `refract.perfCardStyle`,
`refract.pcHideScore` and `refract.pcCountryMode` are all intact and are the
values the prescripts pinned AGAINST. Re-read after the lane: still 0 tagged
studios, 0 tagged galleries, and group 1 with no tags, no scenes and no
containing groups.

---

## 0. Which chips actually open a list, read off Stash rather than assumed

The brief's first job. `PopoverCountButton` is an `OverlayTrigger` with a
`Tooltip`: a link with a label and no list. A `HoverPopover` is a list of
real links to the records the count is counting. Only the second is a gap,
and the two are not distributed the way a glance at the row suggests.

| card | chip | Stash's piece at v0.31.1 | list? |
|---|---|---|---|
| studio | scenes, images, galleries, groups, performers | `PopoverCountButton` | no |
| studio | **tags** | `HoverPopover` + `TagLink linkType="studio"` | **yes** |
| studio | o count, organised | `OCounterButton`, `OverlayTrigger` | no |
| **tag** | **every chip** | `PopoverCountButton`, all seven | **none at all** |
| group | **scenes** | `HoverPopover` + `SceneLink` | **yes** |
| group | **tags** | `HoverPopover` + `TagLink linkType="group"` | **yes** |
| group | **groups** | `ContainingGroupsCount` + `GroupTag linkType="sub_group"` | **yes** |
| group | o count | `OCounterButton` | no |
| gallery | images | `PopoverCountButton` | no |
| gallery | **tags** | `HoverPopover` + `TagLink linkType="gallery"` | **yes** |
| gallery | **performers** | `PerformerPopoverButton linkType="gallery"` | **yes** |
| gallery | **scenes** | `HoverPopover` + `SceneLink` | **yes** |
| image | **tags** | `HoverPopover` + `TagLink linkType="image"` | **yes** |
| image | **performers** | `PerformerPopoverButton linkType="image"` | **yes** |
| image | **galleries** | `HoverPopover` + `GalleryLink` | **yes** |
| image | o count, organised | `OCounterButton`, a bare button | no |

**The tag card has no hover list on any chip.** All seven of its counts are
`PopoverCountButton`. Verified live rather than only in the source: on
`/tags?perPage=40` the DOM grid carries **zero** `HoverPopover` triggers in
any `.card-popovers` row, and the canvas grid carries **zero** popover chips.
Same list, item for item, and the list is empty on both.

**The group card's one canvas chip is two of Stash's counts.** Stash's
`RelatedGroupPopoverButton` draws one button holding the containing groups (a
`HoverPopover` of `GroupTag`) and the sub-group count (a tooltip and a link);
the canvas draws one chip for the sum. That divergence is inherited, not
introduced here. The list it opens is the containing-groups one, because that
is the only list of the two, and a group with sub-groups and no containing
groups opens nothing, exactly as the DOM card does not.

### Which of Stash's pieces are in the registry, read live

| piece | registered | how it is used |
|---|---|---|
| `HoverPopover` | **yes** | used as it is |
| `TagLink` | **yes** | used as it is |
| `SceneLink`, `GalleryLink`, `PerformerLink`, `GroupTag` | **NO** | not `PatchComponent`s |
| `PerformerPopoverButton`, `PopoverCountButton` | **NO** | same |

The four unregistered ones render three elements deep and every one of those
elements IS published: `Badge` and `Link` off `PluginApi.libraries`, the URL
off `PluginApi.utils.NavUtils`. So they are rebuilt from Stash's own pieces
and only the arrangement is ours, which is the fallback `grid/src/hosts.ts`
took for `PopoverCountButton`. `chipCapability()` asks for all of it live.

---

## 1. The ten lists. `6e93c51`

`grid-entities/src/chips.ts` (new), `spec.ts`, `grid.ts`, `component.ts`,
`index.ts`, `tsconfig.json`.

### What was taken from the shared module and what was not

`hostCapability()` is **imported** from `grid/src/hosts.ts`, read-only, the
way `renderer.ts` imports the shared tilt. That file pulls in nothing but its
own type-only `pluginApi`, so no pixi is involved; `tsconfig.json` gained a
`paths` entry for `react` beside the existing one for `pixi.js`, because
`grid/node_modules` does not exist in a worktree and the type-only
`import type * as ReactNS from 'react'` over there resolves nowhere without
it. The bundle's `pixi.js` alias is unchanged and still points at this
folder's copy.

`CardChipHosts` is **not** taken, and the reason is a fact about the module
rather than a preference: its `TagChip` passes `linkType: 'performer'` as a
literal and its `CountChip` covers the four types a performer card counts.
These five cards need `linkType` studio, group, gallery and image, and four
list shapes a performer card has none of. There is no seam in the module for
any of that and `grid/src` belongs to another lane, so `chips.ts` is the
shared module's shape, function for function, on this surface.

**FOR THE OVERSEER**: the honest form is one module for all three callers,
with `linkType` on the tag chip and an open content slot for the rest. This
lane wrote its file to make that merge a move rather than a rewrite.

### The trigger is the chip, and the stage is beside it

`HoverPopover` renders its trigger as a `<div>`. The element a pointer is
actually over is the chip, which is a `<button>`, and a div inside a button
is not phrasing content. So the piece is portalled into a **stage**: an empty
div beside the chip in the hit layer, drawing nothing, not a tab stop, and
taking no pointer (the hit layer's `pointer-events: none` is inherited and
nothing opts in). The chip forwards its own `pointerenter`, `pointerleave`,
`focus` and `blur` into the trigger as the `mouseover` / `mouseout` crossing
`HoverPopover` already listens for, and `HoverPopover`'s own `target` prop
anchors the popover on the chip. Nothing here needed a CSS rule, which is why
this lane ships no stylesheet change and needed no CSS dev plugin.

### Measured: every list, canvas against the theme's DOM card

Real pointer, `PROBE_HOVER`, same route and same width on both, the DOM chip
found by its own rect in a prior run. **Item for item and href for href** is
the whole content of the popover compared element by element.

| card | chip | route | items | identical, item and href | class | box | background | radius | portal |
|---|---|---|---|---|---|---|---|---|---|
| studio | tags | `/studios?perPage=250` (fx) | 3 / 3 | **yes** | identical | 134 x 203.73 both | `rgba(20,20,24,0.97)` both | 12px both | body both |
| tag | (none) | `/tags?perPage=40` | 0 / 0 | **yes, both empty** | | | | | |
| group | scenes | `/groups` (fx) | 2 / 2 | **yes** | identical | 134 x 115.59 both | identical | identical | body both |
| group | tags | `/groups` (fx) | 3 / 3 | **yes** | identical | 134 x 203.73 both | identical | identical | body both |
| group | containing groups | `/groups` (fx) | 1 / 1 | **yes** | identical | 219.77 x 137.45 both | identical | identical | body both |
| gallery | performers | `/galleries` by performer 5 | 3 / 3 | **yes** | identical | 426 x 217.55 both | identical | identical | body both |
| gallery | scenes | the same | 1 / 1 | **yes** | identical | 134 x 27.45 both | identical | identical | body both |
| gallery | tags | `/galleries` (fx) | 3 / 3 | **yes** | identical | 134 x 203.73 both | identical | identical | body both |
| image | tags | `/images` by tag 2675 | 1 / 1 | **yes** | identical | 134 x 58.80 both | identical | identical | body both |
| image | galleries | the same | 1 / 1 | **yes** | identical | 134 x 27.45 both | identical | identical | body both |
| image | performers | `/images` by performer 298 | 1 / 1 | **yes** | identical | 148 x 217.55 both | identical | identical | body both |

The class is `fade hover-popover-content show popover bs-popover-bottom` on
every one of them, on both builds, which is what makes the theme's own
`.hover-popover-content` rules land: measured in light as well, both builds
report `rgba(255,255,255,0.82)`, the theme's light token, not a copy.

Four of the eleven lists are worth quoting, because they are the ones a
reimplementation would have got wrong:

- **the studio tag list's hrefs are studio-filtered**, e.g.
  `/studios?c=(...tags INCLUDES_ALL 2519 Advanced Performer Rating...)&sortby=name`,
  which is what `linkType: 'studio'` buys and a scene-filtered list would
  have missed. The group card's are `/groups?c=(...)`, the gallery's
  `/galleries?c=(...)`, the image's `/images?c=(...)`.
- **the gallery's scene list prints `(1).mp4`**, the first file's basename,
  because `objectTitle` falls back to it when the scene has no title. Both
  builds print it and both link to `/scenes/146005`.
- **the image's gallery list prints `babecynthiaxoxo`**, the FOLDER's
  basename, which is `galleryTitle`'s third branch. Note that its order is
  title, then files, then folder, the opposite way round from `spec.ts`'s
  copy for the card's own name; the wrong order would have printed an empty
  chip on this library, where these galleries are folder-based.
- **the performer lists are in Stash's `sortPerformers` order**, gender then
  name: Aaliyah Hadid, Abella Danger, Adriana Chechik on gallery 17718, the
  same three in the same order on both builds. The order is part of the list.

**Where the popover opens.** The canvas anchors on the drawn pill; Stash
anchors on its own wrapper div, which is 2.5px taller on each side than the
pill inside it. So the list opens the same distance under the thing it
belongs to and 5 to 6px higher in absolute terms on the studio and group
cards, and the two agree to 1px where the DOM's trigger IS the pill
(`.performer-count`, `.tag-count`, `.gallery-count`, `.scene-count` all carry
their own class and are the button's own box): image tags 435 against 435,
image performers 435 against 436, gallery performers 456 against 457, gallery
scenes 456 against 457. The x agrees exactly on every one of the eleven.

`shots/popover-sbs.png` is the studio tag list open on the canvas card beside
the theme's DOM card, at 2x, reduced motion.

### They open on focus, which the theme's own card does not do

`HoverPopover` shows on `onMouseEnter` and has nothing else, so on Stash's own
card every one of these lists is unreachable without a pointer. Measured with
`PROBE_KEYBOARD=1` so Chrome has seen a real keyboard event, then scripted
steps, on `/studios` at 1440:

| step | canvas | the theme's DOM card |
|---|---|---|
| `focus()` on the tag chip | focused, accessible name **`3 Tags`** | the trigger div is not focusable |
| `.hover-popover-content` 900ms later | **shown, the same 3 items** | **not shown** |
| `blur()`, 900ms later | **not shown** | not shown |
| the chip's focus ring | `2px solid rgb(192,132,252)`, offset 2px | the same ring on Stash's own button |

`PROBE_AX_SEL=".refract-eg-count[aria-haspopup]"` over Chrome's accessibility
tree reports all 25 chips as `role: button`, `name: "3 Tags"`,
`focusable: true`, `disabled: false`. This is the canvas ahead of the DOM
card, the same way grid-hosts and front-adopt left their surfaces; the DOM
card could take the same treatment, and that is a ruling rather than a fix
this lane can make, because it is `refract.js`.

### The chips' own buttons are unchanged

Same element, same tab order, same ring, same click. The card's tab order
read off the hit layer in document order is `a.refract-eg-hit`,
`button.refract-eg-check`, `button.refract-eg-count`, `button.refract-eg-fav`,
then the next card's, which is what entitygrids-fixes-4 left. The only
attribute added is `aria-haspopup="true"`, on the chips that now have a
popup.

### The popover never moves the drawn card

Whole-frame proof, `/studios?perPage=250` at 1440 dark, reduced motion, the
resting row (0, 120, 1440, 460) compared between the build before this lane
and the build after:

| | mean absolute difference | max |
|---|---|---|
| studios, dark | **0.0000** | **0** |
| studios, light | **0.0000** | **0** |
| images with the studio-logo fixture, dark | **0.0000** | **0** |

Byte-identical, which also re-proves entitygrids-inventory's logo-ink result
without re-deriving it: the ink cannot have moved if not one pixel did.

### The tilt holds with a popover open

Same run as each popover reading. With the pointer parked on a chip and the
list open, `__refractEgTilt().stats.active` is **true**, the card's four
corners are reported, and its targets carry the hover transform
(`.refract-eg-hovering` on 4 of them). On `/studios` at 1440 the tilted card's
corner bounding box with the list open is
`8.41, 133.69, 286.74 x 300.58`; the DOM card's own box at the same pointer
position is `8.41, 133.67, 286.75 x 300.59`. Under lite the list still opens
and the tilt is correctly absent; under reduced motion the list opens, the
tilt is absent and the hover scale is kept, which is entitygrids-fixes-4's
finding 5 intact.

### And the pointer can reach the list

6.8 rule 1. A real pointer moved from the chip down into the popover: the
list stays open on both builds. Moved from the chip to (1380, 60), a corner
of the page with no card under it: the list closes on both.

---

## 2. The rating banner's hover fade. `6e93c51`

**Ruled**, and found by entitygrids-tilt: `GridCard/styles.scss` at v0.31.1 is
one rule for two elements,

```scss
.rating-banner { transition: opacity 0.5s }
&:hover, &:active { .rating-banner, .studio-overlay { opacity: 0 } }
```

nothing in `css/` overrides it, and the canvas kept drawing the banner. The
banner is already a sprite, so it needed the ramp and nothing else. The fade
clock is now normalised - one 1-to-0 factor per card, multiplied by each
sprite's own resting opacity, 0.75 for `.studio-overlay` and 1 for
`.rating-banner` - which leaves the overlay's arithmetic identical
(`0.75 * (1 - e)` is what it already computed) and is why the overlay's own
measurements still stand.

`/studios?sortby=rating&sortdir=desc&perPage=40` at 1440 dark, reduced
motion, the one rated studio's card. The clip is (10, 135, 90, 90), the
banner's box (24.33, 149.44, 56 x 56) grown to hold it through the hover
scale. The DOM banner reports computed `opacity` **1** at rest and
`transition: opacity 0.5s`.

| mean grey over the clip | at rest | hovered, settled | after the pointer leaves |
|---|---|---|---|
| the theme's DOM card | 50.48 | **41.15** | 50.48 |
| canvas before | 50.06 | **56.82** | 50.06 |
| canvas after | 50.06 | **42.02** | 50.06 |

The hovered divergence from the DOM goes from **15.67** grey levels to
**0.87**. Differenced pixel by pixel over the same clip, which removes the
two builds' shared ground:

| | mean absolute difference |
|---|---|
| the DOM's resting card against the canvas's, either build | **2.585** (the noise floor: two renderers drawing one card) |
| the DOM's hovered card against the canvas **before** | **15.791** |
| the DOM's hovered card against the canvas **after** | **1.107** |
| the canvas **after** against the canvas **before**, at rest | **0.000** |
| the same, after the pointer leaves | **0.000** |

The hovered divergence is now smaller than the resting one, which is to say
it is inside the difference the two builds already had before anything faded.
At rest and after leaving, the two builds are byte-identical.

**The ramp**, screenshots of the same clip at their own timestamps from
`window.__acts`, the pointer moving at t=164 on the DOM and t=35 on the
canvas:

| ms after the move | the theme | canvas after |
|---|---|---|
| 0 | 50.48 | 50.06 |
| ~135 / ~135 | 44.03 | 48.92 |
| ~275 / ~275 | 41.50 | 43.71 |
| ~415 / ~415 | 41.15 | 42.12 |
| ~555 / ~555 | 41.15 | 42.02 |
| settled (2.2s) | 41.15 | 42.02 |

Both are done by about half a second and both then hold.
`shots/banner-fade.png` is the nine crops at 3x: the DOM, this build and the
build before, each at rest, hovered and after the pointer leaves.

**The studio overlay's fade did not move.** Same route and clip as
entitygrids-tilt's, `/images` studio 2358 at 1440 dark, reduced motion:

| | at rest | hovered, settled | after leaving |
|---|---|---|---|
| the theme | 83.19 | 85.01 | 83.19 |
| canvas before | 82.60 | 85.85 | 82.65 |
| canvas after | **82.60** | **85.85** | **82.65** |

identical to three figures, so the shared clock carries both sprites and
changed neither.

---

## 3. The hover ended when the pointer left the card, and it did not

Not in the brief, found while measuring it, and fixed because the popovers
make it ordinary to meet.

The chips and the favourite listened for `pointerenter` and for nothing else.
The chips are SIBLINGS of the card's hit rect rather than children, so moving
onto one fires `pointerleave` on the rect; moving off the chip and out of the
card fires nothing, and the card stayed hovered - scaled, tilted, its glare
frozen - with nothing able to release it. Measured on the build BEFORE this
lane, `/studios?perPage=250` at 1440 dark, a real pointer to card 0's tag
chip and then to (1380, 60):

| | before | after | the theme's DOM card |
|---|---|---|---|
| `.refract-eg-hovering` targets, 1.2s after leaving | **4** | **0** | n/a |
| tilt `active` | **true** | **false** | n/a |
| hovered hit rect | `11.54, 136.42, 284.11 x 297.34` | **none** | none |
| `.grid-card:hover` | | | **none** |

Every target now holds its own key and the hover ends when the last one is
released. The release is deferred by one turn of the event loop, because a
pointer crossing from one of a card's targets to another fires the leave
BEFORE the enter and clearing at once would drop the hover and rebuild it,
costing a texture and a fresh tilt for a crossing the user did not make. Any
enter inside that turn cancels it.

With the fix the canvas also matches the DOM in the one case that reads
strangely at first: a pointer that travels from the chip INTO the popover
leaves the card, so the card un-hovers while its list stays open. That is
what Stash's own card does, measured beside it (`domHovered: none` with the
list open), because the popover is portalled to the body and is not inside
the card.

---

## 4. The shared tilt's `glare` option, and its `resize`. `5d977f9`

Relayed by the coordinator after grid-tilt-2 landed on `entity-pages` at
`ae4b67e`. Two workarounds in `renderer.ts` came out:

- **`border: cardW / 2` on the image card** became `glare: false`. The old
  line made the glare's square zero wide and its clip empty so the layer drew
  nothing, and it also told the module the card had a half-card border, which
  was true of nothing. Now `border` is each type's own rim again (1 on studio,
  tag and group, 0 on gallery and image) and the image card asks for no
  glare.
- **destroying and rebuilding the tilt per card size** became the module's
  own `resize`. The rebuild existed because `resize` used to leave the old
  glare sprite and clip mask in the layer and the discarded card-sized white
  rounded rectangle started drawing itself; grid-tilt-2 fixed that.

Re-measured once at 1440, `PROBE_HOVER="60,200"`:

| | canvas | the theme's DOM card |
|---|---|---|
| studio card, tilted corner bounding box | `8.41, 133.69, 286.74 x 300.58` | `8.41, 133.67, 286.75 x 300.59` |
| studio card, glare square | **542.40** | 542 (`offsetWidth`, an integer) |
| studio card, `stats().glareParts` | **2** | one `.stash-tilt-glare` per card, 250 of them |
| image card, tilted corner bounding box | `8.37, 133.52, 286.82 x 305.19` | `8.36, 133.50, 286.84 x 305.18` |
| image card, glare size | **0.00** | **zero `.stash-tilt-glare` nodes** |
| image card, `stats().glareParts` | **0** | |

Every axis within 0.02px, and the image card still sweeps nothing. The
corner readings agree with entitygrids-tilt's own at the same pointer
position to its recorded worst of 0.08px.

**And the resize does not leak.** `/studios` at 390 has six distinct row
heights over its first twelve rows, so a pointer moving between rows is a
resize. A real pointer walked three rows of 285.91, 316.11 and 300.02 four
times over and settled on the middle one:

| | mean absolute difference | max |
|---|---|---|
| twelve crossings, against that same card hovered on its own from a fresh load | **0.000** | **0** |

against the 88.320 the workaround was written to remove.
`shots/tilt-resize.png` is the two crops side by side.

---

## What did not regress

Everything below measured on the final build, `pre-relfx.js` on so the
popover chips exist, against the same expression on the committed build at
`bf47c93` through the same dev plugin.

`/studios?perPage=250`, `/tags?perPage=250`, `/groups`,
`/galleries?perPage=40` and `/images` filtered to tag 2675, at 1440 and 390:

| | before | after |
|---|---|---|
| live cards, every route and width | 25/10, 25/12, 1/1, 25/12, 25/12 | **identical** |
| targets (anchors and buttons) | 136/58, 88/41, 5/5, 101/49, 100/48 | **identical** |
| count chips | 61/28, 13/5, 3/3, 51/25, 50/24 | **identical** |
| overlapping target pairs | 111/48, 63/29, 4/4, 76/37, 75/36 | **identical** |
| hit test, self at centre | 84/87, 52/53, 5/5, 51/51, 50/60 | **identical** |
| horizontal overflow | none | **none** |
| roots, canvases, DOM cards, `<video>` elements | 1, 1, 0, 0 | **1, 1, 0, 0** |
| uncaught errors | 0 | **0** |
| the console's not-drawn line | **1 per route** | **0** |
| popover chips / stages / triggers | 0 | 25/0/3/27/50 at 1440, matching the DOM's own list count per card |

The overlap figure counts every pair whose rects intersect, which includes a
card's own check, favourite and chips over its own hit rect; it is quoted
because it is unchanged, not because zero would be right.

**Document nodes, and what the popovers cost:**

| route, width | before | after | popover chips | nodes per chip |
|---|---|---|---|---|
| `/studios` 1440 | 655 | 730 | 25 | **3.00** |
| `/studios` 390 | 577 | 607 | 10 | **3.00** |
| `/tags` 1440 | 596 | 596 | 0 | - |
| `/tags` 390 | 549 | 549 | 0 | - |
| `/groups` 1440 | 473 | 482 | 3 | **3.00** |
| `/galleries` 1440 | 636 | 717 | 27 | **3.00** |
| `/galleries` 390 | 584 | 626 | 14 | **3.00** |
| `/images` 1440 | 638 | 788 | 50 | **3.00** |
| `/images` 390 | 586 | 658 | 24 | **3.00** |

Exactly three nodes per chip that opens a list: the stage, Stash's own
trigger div and the transparent face inside it. The tag grid pays nothing at
all, because its card has no list.

**Frame cost at rest is unchanged.** Three-second `requestAnimationFrame`
samples on `/studios?perPage=250` at 1440, both builds through the same dev
plugin. Headless Chrome runs the loop uncapped here, so the interval is the
whole main-thread cycle.

| condition | build | fps | mean interval | p95 | longtask | tilt renders | tilt ms |
|---|---|---|---|---|---|---|---|
| at rest | before | 359.99 | **2.778** | 2.900 | 0 | not built | - |
| at rest | after | 360.00 | **2.778** | 2.900 | 0 | not built | - |
| pointer parked on a card | after | 359.99 | 2.778 | 2.900 | 0 | 1081 of 1081 | 30.5 |
| pointer parked on a chip, list open | after | 358.65 | **2.788** | 2.900 | 0 | 1077 of 1077 | 35.0 |

Identical to three decimals at rest. An open popover costs 0.010ms of main
thread per frame, which is entitygrids-tilt's own figure for a parked
pointer.

**Three scroll cycles**, each assigning `scrollTop = scrollHeight`, waiting a
second, assigning 0, waiting a second, at 1440 and 390: the stage count
tracks the live-card count exactly at every one of seven samples per width
(25 and 25 at 1440, 10 and 10 at 390), **zero detached stages**, **zero
orphaned triggers**, the node count returns to its starting value on every
cycle, no console errors. A chip re-mounted by the virtualiser opens its list
with a real pointer after a full scroll down and back: same 3 items, same
hrefs, same box.

**Conditions**, `/studios?perPage=250` at 1440, all on the final build: light,
lite, reduced motion and a `PROBE_RESIZE` sweep through 1440, 968, 807, 600,
390 and back to 1600 all report 25 cards, 136 targets, 25 popover chips, 25
stages, 730 nodes, no overflow and no errors. The list opens in every one of
them; under lite it opens 5px higher because the card does not scale, and the
popover takes the theme's light token in light mode on both builds.

**The other lanes' proofs.**

- entitygrids-inventory proof 1, the studio logo: the resting row on `/images`
  studio 2358 with the logo fixture is **0.0000** mean absolute difference,
  max 0, between this build and the one before, so the ink box, the ink
  pixels and the mean grey inside it are all unchanged by construction.
- entitygrids-inventory proof 2, the animated preview: four fixtured cards
  hovered in turn, then a card with no clip, then the pointer off.

  | | result |
  |---|---|
  | cards that attached a sprite and drew a frame | **4 of 4** |
  | `<video>` elements in the document | **0** |
  | the card with no clip | index -1, nothing attached, nothing drawn |
  | leaving | detached, index -1 |
  | console errors | **0** |

- entitygrids-tilt's overlay fade: the three numbers above, identical.
- entitygrids-tilt's resting row parity: **0.00** in dark and in light.

---

## The console line, and the switch help for the overseer

`index.ts`'s not-drawn line named four things, then one. It now names nothing,
and it is CONDITIONAL rather than absent: `chipsDrawable()` asks
`PluginApi.components`, `PluginApi.libraries` and `PluginApi.ReactDOM` live,
and only a host missing one of those pieces gets a line, which then says
which piece. On this box, on all five routes at both widths and in every
condition measured, **the console prints no not-drawn line**.

The switch's help text is in `refract.js`, which this lane may not edit. The
entity grids row currently reads:

> One thing is not drawn yet: the hover lists behind a card's counts.

That clause is now false. **The exact replacement sentence is:**

> Nothing is missing: the entity grids draw everything the theme's own cards
> do.

---

## What is left, and what needs the overseer

1. **`hosts.ts` should be one module for three callers.** It wants a
   `linkType` on its tag chip and an open content slot, so the scene grid,
   the entity grids and the home rows stop keeping three shapes of the same
   thing. `chips.ts` was written to make that a move.
2. **The theme's own DOM cards have no keyboard path to any of these lists**,
   and the canvas cards now do. Same ruling grid-hosts and front-adopt left
   open, now on five more surfaces.
3. **The group card's one chip is still two of Stash's counts.** Its value is
   `sub_group_count + containing_groups.length` where Stash draws the two
   separately with their own destinations, and only the containing-groups
   half has a list. Inherited, recorded here with the popover beside it.
4. **The popover anchors on the drawn pill, Stash's on its wrapper div.** The
   list opens 5 to 6px higher on the studio and group cards for that reason
   alone. Following the DOM exactly would mean anchoring on a box the user
   cannot see; recorded rather than matched.
5. Everything entitygrids-fixes-3 left open and no lane since has touched:
   thumbnail sharpness (0.79 to 1.01), a card at a fractional screen x having
   a softer rim, `--shadow-2xl` being added rather than swapped on hover, and
   `08_misc_mid.css` drawing the stripped O counter in `--accent-bright` at
   3.92:1 on the light card.
6. **The gallery and group rating banners still hang outside their cards on
   the DOM**, which `spec.ts` records: `03_cards.css` pins the banner for
   performer, scene and studio cards and `08_misc_mid.css` pins the image
   card's, and gallery and group are in neither list. The canvas draws the
   theme's intent; the two-selector CSS fix that makes the DOM card agree is
   still the overseer's.
