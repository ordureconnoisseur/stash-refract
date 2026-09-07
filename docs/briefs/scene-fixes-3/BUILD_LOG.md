# Owned scene panel: fix round 3

The five findings in `docs/briefs/review3-scene/REVIEW.md` (lane
`review3-scene`), fixed and measured. Worktree
`Projects\stash-refract-scenefix3`, branch `scene-fixes-3`, off
`entity-pages` at `c41508d`.

Everything is in `pages-scene/src` with `pages-scene/dist` rebuilt and
committed beside it, plus one breakpoint value in
`css/07_scene_details.css` and one row in
`docs/briefs/owned-pages/LEDGER.md`. `refract.js` is not touched.

## Environment

| Fact | Value |
|---|---|
| Stash | v0.31.1, through the auth proxy on :9998, the real database |
| Deployed build measured against | `FULL TREE 5ce3b53 entity-pages (overseer, v1.25.0 candidate after fix round 3)`; every file this surface loads compared with `\r` stripped and identical to the tree: `refract.js` `ca92f4134aac`, `css/07_scene_details.css` `2c778dc4d0ee`, `css/14_light.css` `b1b2e2dd0781`, `pages-scene/dist/refract-scene.js` `27a93b50113d`, `pages-scene/dist/refract-scene.css` `663fdd57ff7b` |
| Probe port | 9254, `PROBE_LANE=scene-fixes-3`, private copies of `probe.js`, `stamped.sh` and `entity/` |
| Write guard | the shared `pre-guard.js` plus this lane's `pre-guard-wide.js` (merge, `SceneUpdate` with its capital S, scan, generate, destroy, draft, the saved-filter mutations), on every run |
| Flag seeding | `pre-ownScenePage-on.js` / `-off.js`, pinned through `Storage.prototype`; every run asserts `body.refract-owned-scene` |
| Scenes | 103836 (24 tags, 2 performers, a description), 32880 (138 tags), 17783 (1 tag, 1 performer), 17189 (sparse), 186179 (7 performers) |

**Two dev plugins**, per the plugin-order note in
`docs/briefs/owned-pages/LANE_TEMPLATE.md`.
`refract-scenefix3-dev` sorts after `refract` and so loads FIRST; its
`pre-onepatch.js` companion drops any LATER registration of `ScenePage`,
and **every run in this log asserts it dropped exactly one**, which is
how a run proves it measured this lane's copy and not the theme's.
`aaa-refract-scenefix3-dev-css` sorts before `refract` and so loads LAST.

The theme's own deploy directory was never written.

### What the lane template got wrong for this page, first

**A CSS dev plugin that ships ONE sheet is not a tie-breaker, it is a
re-ordering.** The obvious rig ships only the sheet the lane changes.
Because the plugin loads last, a lone copy of `07_scene_details.css`
also beats every theme sheet that legitimately loads AFTER 07, and one
of them is load-bearing here: `12_mobile.css`'s
`:is(.scene-tabs, .image-tabs) { display: block !important }` is what
re-shows the panel below 768 against 07's own `display: none` at
1199.98. With 07 alone in the dev plugin the panel measured **0 x 0 at
390** and every control in it reported a zero box, which reads exactly
like a bundle that broke the phone layout.

The fix is to ship the whole TAIL of the theme's CSS list, from the
sheet you change to the end, in the theme's own order, so the relative
order inside the tail survives the shift. This lane's `deploy-dev.sh`
ships 21 sheets and asserts, for every one it does not own, that the
worktree copy is byte-identical to the copy Stash is serving.

**The shared probe now has the multi-click step both round-3 reviewers
said it lacked.** `PROBE_ACTIONS` with `clickSel` is a real
`Input.dispatchMouseEvent` press and release at an element's own centre,
resolved in the page, so a sequence like kebab, Merge, Cancel is three
real clicks. Every hand-over proof below is driven that way; nothing in
R1 uses `element.click()`.

Two things it still cannot do without help:

- **The operations menu's real target is the theme's proxy, not
  Stash's.** `refract.js` paints `.st-op-menu-overlay` over the open
  dropdown and forwards the click. Stash's own `.dropdown-item` nodes
  measure `0, 0, 0, 0` while the overlay is up, so `clickSel` on them
  reports NOT FOUND. The clickable node is `.st-op-menu-item`.
- **The menu card can fall outside a short window.** At `390x844` the
  card lands at y 869 and the Merge item cannot be clicked at all. The
  merge proofs at 390 run in a `390x1200` window, which is the same
  taller-window need the round-2 lane recorded for a pixel scan at 807.

---

## R1. The hand-back returns the panel with everything that was in it

### The reproduction, with real clicks

103836, dark, switch on, `PROBE_ACTIONS` driving real pointer presses.
The reading is the rating group's child count, the favourite heart's box
and the number of visible focusable controls in the strip.

| | rating group children | favourite heart | visible strip controls |
|---|---|---|---|
| 1600, at rest | 3 | `119.8, 206.3, 22, 22` | 9 |
| 1600, after Edit and back | **1** | **absent** | **8** |
| 1600, 2.5s later | **1** | **absent** | **8** |
| 390, at rest | 3 | `23, 389.9, 22, 22` | 9 |
| 390, after Edit and back | **1** | **absent** | **8** |

Byte for byte the review's own table, so the fault is this build's and
not the review's rig.

### The mechanism, and why the signal cannot be re-fired

`SceneRoute` returned early when it handed over
(`if (!owning) return fallback;`), so the whole owned tree including the
marquee and the strip was unmounted and a fresh one mounted on the way
back. Advanced Rating appends `#adv-favourite-trigger` inside
`.scene-toolbar-group` and re-injects only when `stash:location` reports
a CHANGED `window.location.pathname`, then polls for its anchor a
bounded number of times. A hand-over changes no path, so the node was
destroyed and nothing put it back until the user happened to navigate.

Re-dispatching the plugin's signal is not available for the same reason
the performer lane recorded: `onLocationChange` reads
`window.location.pathname` itself and acts only when it differs from its
own module-private `lastPath`. No event this panel can fire looks like a
route change. The answer is in the page.

### What was built, and the one thing that had to change

The performer page's answer, ported: two flags where there was one.
`mounted` is whether the panel's tree exists; `owning` is whether it is
the panel on screen. They differ for exactly the length of a hand-over.
The route's return became fixed slots in one fragment rather than an
early return, because React reconciles a fragment's children by position
and an early return changes the tree's top-level type, which is the
unmount. The panel renders through `createPortal` into a container the
route creates once, and a layout effect lifts that container out of the
document while Stash's form or dialog is up and puts it back after.

`display: none` was measured and rejected on the performer page and the
reasoning carries: a hidden copy is still a copy, and the plugins on a
Stash page find each other by asking the document whether their own node
already exists anywhere in it.

**The one change from the performer page is where the container sits,
and it is not a preference.** There the stage is a `display: contents`
wrapper inside a `display: contents` host. Here the panel's root has to
stay a DIRECT CHILD of Stash's `.row`:

- `07_scene_details.css:34` builds the whole two-column scene layout out
  of `.main.container-fluid > .row:has(> :is(.scene-tabs, .image-tabs))`
- `07:76`, `07:81` and `07:110` key the collapse reflow and the
  divider's seam on `:has(> .scene-tabs.collapsed)`
- `07:162` restacks the panel below 1200 through the same selector
- `01_tokens.css:370` sets the page's outer padding from
  `.main.container-fluid:has(> .row > :is(.scene-tabs, .image-tabs))`

`display: contents` makes a wrapper transparent to LAYOUT and not to
SELECTORS, so a wrapper around `.scene-tabs` leaves every one of those
matching nothing. So **the stage IS `.scene-tabs`**: an element this
bundle creates, whose class list (including `collapsed`) is written by a
layout effect because the element is ours, and which is inserted as the
SIBLING of a `display: contents` marker React renders at the place the
panel belongs. Measured, the row's children read

    DIV.scene-tabs refract-sp order-xl-first order-last
    DIV.refract-sp-host
    DIV.scene-divider d-none d-xl-block
    DIV.scene-player-container

with `grid-template-columns: 385px 1155px` and container padding
`21px 0px 0px`, which is what the page reads with no bundle at all.

Two things travel with that decision. `SceneDialogs` stays inside the
stage, because every one of the four is a Bootstrap modal that portals
to `document.body` and renders nothing where it is declared. The
`.scene-divider` does NOT: it is a direct child of the row by the same
`:has(> .scene-divider)` rule that makes the row a containing block, it
holds no third-party injection, and Stash renders its own while the
panel is away. So it moved up into the route and is drawn only while we
own the page.

While on standby the tree also stands down from everything global: the
tab panels unmount, because they are Stash's own panels and Stash is
rendering its own copies; the page keybinds and the rating keybinds are
released, because a keybind is global and Stash's panel binds the same
keys; and the title effect gives the title back.

### The proof

Real clicks throughout. Every run reports `patchDropped: 1`.

**Edit, and back.**

| | rating group children | favourite heart | visible strip controls |
|---|---|---|---|
| 1600, at rest | 3 | present | 9 |
| 1600, after Edit and back | **3** | **present** | **9** |
| 1600, 2.5s later | **3** | **present** | **9** |
| 390, at rest | 3 | `23, 389.9, 22, 22` | 9 |
| 390, after Edit and back | **3** | **present** | **9** |

**A guarded Save.** The title field was dirtied through React's own
value setter from "Anal Sharing" to "Anal Sharing zzz-scenefix3-probe",
then Save (`.tab-pane.active .edit-button`, nth 0) took a real click.

| | group | heart | strip | swallowed |
|---|---|---|---|---|
| at rest | 3 | 1 | 9 | 1 |
| in Stash's edit form | 1 | 0 | 8 | 1 |
| after the guarded Save | **3** | **1** | **9** | **2** |

The swallowed body reads
`{"operationName":"SceneUpdate","variables":{"input":{"id":"103836",...`.

**Merge, and Cancel.** Three real clicks: `#operation-menu`, then
`.st-op-menu-item` nth 5 ("Merge..."), then
`.modal.show button.btn-secondary` nth 1 ("Cancel").

| | group | heart | strip |
|---|---|---|---|
| 1600, at rest | 3 | 1 | 9 |
| 1600, 1.5s after Cancel | **3** | **1** | **9** |
| 1600, 4.5s after Cancel | **3** | **1** | **9** |
| 390 (1200-tall window), at rest | 3 | 1 | 9 |
| 390, 1.5s after Cancel | **3** | **1** | **9** |
| 390, 4.5s after Cancel | **3** | **1** | **9** |

**The document during a hand-over.** Stash's merge dialog up, the
shipped build, both widths:

| | 1600 | 390 |
|---|---|---|
| nodes in our subtree | **0** | **0** |
| of those, painted | **0** | **0** |
| pointer-grid hits in our subtree | **0 of 2,560** | **0 of 768** |
| `.refract-sp-host` in the document | 1 | 1 |
| `.modal.show` | 1 | 1 |
| `body.refract-owned-scene` | absent | absent |
| `.scene-tabs` | 1 (Stash's) | 1 (Stash's) |

The host is the `display: contents` marker React renders; it has no box,
paints nothing and takes no grid cell, and the owned subtree it addresses
has zero nodes in the document. The grid is `document.elementFromPoint`
on a 25px lattice over the whole viewport.

**During the hand-over Stash's own panel shows eight strip controls, not
nine, and that is unchanged by this fix.** The heart is inside our
detached stage for those two seconds and Advanced Rating cannot re-inject
without a path change. On the base build it read eight too, because the
node had been destroyed outright. Nothing got worse during; what changed
is that it comes back after.

**Five round trips.** 103836 at 1600, Edit and back five times, driven
by real clicks, snapshot after each:

| | trip 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| rating group children | 3 | 3 | 3 | 3 | 3 | 3 |
| favourite heart | 1 | 1 | 1 | 1 | 1 | 1 |
| visible strip controls | 9 | 9 | 9 | 9 | 9 | 9 |
| `.scene-tabs.refract-sp` | 1 | 1 | 1 | 1 | 1 | 1 |
| `.refract-sp-marquee` | 1 | 1 | 1 | 1 | 1 | 1 |
| `.refract-sp-host` | 1 | 1 | 1 | 1 | 1 | 1 |
| tag chips | 21 | 21 | 21 | 21 | 21 | 21 |
| nodes under `.scene-tabs` | 473 | 471 | 471 | 471 | 471 | 471 |
| document nodes | 1625 | 1626 | 1626 | 1626 | 1626 | 1626 |
| `document.body` children | 13 | 13 | 13 | 13 | 13 | 13 |
| uncaught | 2 | 2 | 2 | 2 | 2 | 2 |

One panel, one marquee, one host, nothing accumulating over five trips,
and the two uncaught are the pre-existing
`stashUserscriptLibrary7dJx1qPFork` pair the ledger records.

**The two nodes are Stash's, and they go once.** The drop from 473 to
471 is entirely inside the Filters tab: `.container.scene-video-filter`
reads 101 descendants on a cold load and 99 after Stash's own panel has
rendered its copy of it once. The marquee (104) and the strip (92) are
identical before and after, and the count is constant from trip 1 on.

### Nothing visible moved

103836, dark, cold loads at every width, with the fix in:

| width | panel | strip | tab strip | chips | credit-row bottom | doc overflow | pane overflow | uncaught |
|---|---|---|---|---|---|---|---|---|
| 390 | 0, 229.9, 390, 1167.2 | 2, 333.9, 386, 86 | 2, 433.9, 386, 51.6 | 24 | 1369.0 | 0 | 0 | 2 |
| 600 | 0, 527.8, 600, 930.1 | 2, 631.8, 596, 86 | 2, 731.8, 596, 51.6 | 24 | 1429.8 | 0 | 0 | 2 |
| 807 | 20, 676.7, 767, 919.6 | 28.5, 785.2, 750, 86 | 28.5, 885.2, 620, 51.6 | 24 | 1549.8 | 0 | 0 | 2 |
| 968 | 20, 767.3, 928, 666.4 | 28.5, 875.8, 911, 38 | 28.5, 927.8, 620, 36.4 | 24 | 1387.1 | 0 | 0 | 2 |
| 1440 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 | 21 | 946.5 | 0 | 0 | 2 |
| 1600 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 | 21 | 946.5 | 0 | 0 | 2 |

Every one of those is the round-3 review's own figure to the tenth.

### The theme's own panel is untouched

Switch off, 1600, after Edit and back with real clicks: no
`.refract-sp`, no `.refract-sp-host`, no `.refract-sp-stage`, the row's
children read `.scene-tabs`, `.scene-divider`, `.scene-player-container`,
`grid-template-columns: 385px 1155px`, strip `28.5, 198.2, 358, 38`, tab
strip 36.4, zero document and pane overflow, two uncaught. With the
switch off `mounted` is false and this bundle renders nothing at all.

Shots: `shots/r1-strip-1600-before-handback.png` (the heart gone),
`shots/r1-strip-1600-after-handback.png` (the heart back),
`shots/r1-strip-1600-after-rest.png` (the same frame at rest, byte for
byte the same file size, which is the point).

---

## R2. The specification line takes the light ink its old class names had

### What was wrong

`.refract-sp-date`, `-fps` and `-res` are renames of Stash's `.date`,
`.frame-rate` and `.resolution`, and `14_light.css:1073` pins those three
to `color: var(--text)` inside `.scene-subheader`. The rename walked out
from under that rule, and nothing said so: the dark value survives
because the bundle's own `rgba(var(--fg-rgb), 0.45)` happens to equal
what `07` gives the theme's spans in dark, so only light diverges.

Measured from rendered pixels on 103836 at 1600, the clip being the
element's own box, the ground its modal pixel and the ink the extreme
luminance occurring at least twice:

| | declared | ground | ink | ratio |
|---|---|---|---|---|
| owned `.refract-sp-date`, dark | `rgba(255,255,255,0.45)` | 45 | 139 | **4.04** |
| owned `.refract-sp-date`, light | `rgba(0,0,0,0.45)` | 253 | 139 | **3.35** |
| theme's `.date`, dark | `rgba(255,255,255,0.45)` | 45 | 139 | 4.04 |
| theme's `.date`, light | `rgba(0,0,0,0.88)` | 243 | 30 | **15.02** |

### The rule, and why 4.5 and not 3

The comment on `.refract-sp-specs` called this line secondary support
text at the 3:1 floor, and 3.35 does clear 3:1. But on the Details tab
this line is the only place the date, the frame rate and the resolution
appear, which is 3.9's "sole carrier of its information" clause, and
15.02 is the reading the theme's own light rule already took. Two Refract
surfaces in one release showing the same three facts at 3.35 and 15.02 is
the part that cannot be right either way.

3.9's own remedy applies exactly: an element that fails its floor in one
mode is fixed with a partner rule in the other mode's scope. So one
rule, light-scoped, on the three spans and not on the whole line, because
the separators between them are punctuation and keep their own alpha,
which is what the theme's panel does too.

### After

| | computed colour | ground | ink | ratio before | ratio after |
|---|---|---|---|---|---|
| `.refract-sp-date`, dark | `rgba(255,255,255,0.45)` | 45 | 139 | 4.04 | **4.04** |
| `.refract-sp-date`, light | `rgba(0,0,0,0.88)` | 253 | 31 | 3.35 | **16.20** |
| `.refract-sp-fps`, dark | `rgba(255,255,255,0.45)` | 45 | 139 | 4.04 | **4.04** |
| `.refract-sp-fps`, light | `rgba(0,0,0,0.88)` | 253 | 31 | 3.35 | **16.20** |
| `.refract-sp-res`, dark | `rgba(255,255,255,0.45)` | 45 | 138 | 3.99 | **3.99** |
| `.refract-sp-res`, light | `rgba(0,0,0,0.88)` | 253 | 34 | 3.31 | **15.64** |

Dark is unchanged to the pixel in all three. Light lands a little above
the theme's own 15.02 because the two panels stand on different grounds,
253 against 243, not because the ink differs: both compute
`rgba(0, 0, 0, 0.88)`, which is `var(--text)` in light.

The theme's own panel is unmoved, measured with the flag off in the same
session: ground 243, ink 30, **15.02**.

Nothing else moved. 103836 at 1600, both modes: panel `20, 89.8, 385,
890`, strip `28.5, 198.3, 358, 38`, tab strip `28.5, 250.3, 358, 36.4`,
21 chips, credit-row bottom 946.5, zero document and pane overflow, two
uncaught, 473 nodes. The three spans keep their boxes:
`38.5, 169.6, 66.2, 16.8` for the date in both modes.

Shots: `shots/r2-specs-light-before.png`,
`shots/r2-specs-light-after.png`.

---

## R3. The touch floor covers the whole stacked range

### What was wrong

The floor lived inside `@media (max-width: 820px)` and the layout it was
written for runs to 1199.98. Below 1200 the panel leaves the sidebar
column, goes full page width under the player, wraps its tag chips seven
across and draws its faces at 34px, which is 6.4's own rule for this
panel: it must work at 700 to 1200 wide. So the whole of the floor
switched off at 821 while the touch layout continued for another 380px.

Quarter-pixel `elementFromPoint` scan on both axes over every focusable
control in the panel, each scrolled to the viewport centre first,
103836, dark, the branch base:

| width | vertical | horizontal |
|---|---|---|
| **968** | **0 of 47** | **32 of 47** |
| 807 | 46 of 47 | 45 of 47 |
| 390 | 47 of 47 | 45 of 47 |

Per control at 968, the whole of the panel's vocabulary under the floor:

| control | box | vertical band | horizontal band |
|---|---|---|---|
| the three disclosures | 38.8 x 20.8 | **21.75** | 39.00 |
| the two faces | 34 x 34 | **34.50** | 25.00 / 34.50 |
| tag chip "69" | 29.2 x 20.7 | **21.75** | 30.25 |
| studio eyebrow | 37.9 x 14.7 | **15.75** | 38.75 |
| favourite, organised, kebab, multiview | 22 x 22 | **22.75** | 22.50 |
| counter icon / value | 28 x 26 / 20.5 x 26 | **24.75** | 28.50 / 21.00 |
| tier chip | 75.3 x 24 | **24.75** | 75.75 |
| tab, Details | 100.3 x 28.8 | **29.00** | 101.25 |

Byte for byte the review's own table.

### The rule, and the three parts that did not move with it

The query becomes `max-width: 1199.98px` in `responsive.css`, in the two
`cascade.css` blocks that give the strip's buttons a pseudo-element to
overlay and lift the counter pill's overflow clip, and in the
`07_scene_details.css` block that restates the tab's padding for a 44px
plate. 1199.98 is not a new number: it is the edge the layout already
has, and the one 07 and `12_mobile.css` both use.

Three things deliberately keep the 820 edge, and each was measured
rather than assumed.

- **The strip's second line.** It is bought by the strip being narrow,
  not by the layout being stacked. At 968 the strip is 911px and eight
  44px targets plus the tier chip need about 480, so forcing a break
  would spend 46px of height on a row that already fits. Measured, the
  strip stays 38px tall at 968 and 1199 and 86px at 807 and below.
- **The tab plate's width treatment.** `width: max-content` plus the
  centred overlay plus `.nav-item { min-width: 44px }` exist because a
  386px strip squeezes six tabs to their content. At 968 the items are
  already 85.4 to 106.5 wide with horizontal bands of 86.25 to 107.00,
  so the treatment buys nothing and costs the look: applied there it
  took the active plate from 100.3px to about 44 and the tab row read as
  six words with a small pill under one of them. What those widths need
  is the vertical band, which is the `min-height` and 07's padding, and
  both of those do run the whole range. An inert rule is
  indistinguishable from no rule (10.3), so it is not left switched on
  where it does nothing.
- Everything else in the floor does run to 1199.98, including the tag
  row's gaps and the chip's padding, because those ARE what buys the
  band at those widths.

Two things had to be found by measuring rather than by reading.

- **The strip's column gap belongs to the floor, not to the wrap.** It
  was stated inside the second-line block. Left at 6px above 820, the
  favourite's horizontal band read **39.00** while every other button
  read 44.50: the round buttons take `margin-inline: 11px` and an
  overlay that spans exactly that margin box, so 6px of extra gap stops
  the pitch matching the overlay and the organised button, a later
  sibling, paints its overlay over the favourite's right edge.
- **And the favourite's right margin with it.** With the gap at zero the
  band went to 33.00, not 44. Measured, the favourite's computed
  `margin-right` was `0px`: `10_pills_badges.css` gives every control
  chip `margin: 0` as part of the control-material recipe, and a
  shorthand resets the side the recipe never meant to talk about, which
  is the same trap the second-line block already records for its left
  margin. Above 820 the strip does not wrap and 07's `margin-left: auto`
  is the desktop layout, so only the right side is restated.

### After

| width | vertical before | vertical after | horizontal before | horizontal after |
|---|---|---|---|---|
| **968 dark** | **0 of 47** | **47 of 47** | **32 of 47** | **45 of 47** |
| **968 light** | 0 of 47 | **47 of 47** | 32 of 47 | **45 of 47** |
| 807 | 46 of 47 | 46 of 47 | 45 of 47 | 45 of 47 |
| 600 | 46 of 47 | 46 of 47 | 44 of 47 | 44 of 47 |
| 390 | 47 of 47 | 47 of 47 | 45 of 47 | 45 of 47 |

807, 600 and 390 are unchanged, control for control.

**The misses that remain are the ones the round-2 review already ruled
on.** At 968 they are exactly the two deliberately overlapping avatars,
31.00 and 40.25, and the hit follows what is painted on top. At 807 and
600 they are those two plus the credit disclosure, which the bottom dock
covers: at 600 it reads 0.00 on both axes, and it reads **0.00 on both
axes on the branch base too**, in the same window. That is the review's
own "the bottom dock has no bottom inset at 600 and 807", pre-existing on
both panels and not this lane's.

### What it costs, measured

| width | panel before | panel after | strip | tab strip before | tab strip after | chips | doc overflow | pane overflow |
|---|---|---|---|---|---|---|---|---|
| 968 | 20, 767.3, 928, **666.4** | 20, 767.3, 928, **827.6** | 38 both | 36.4 | **51.6** | 24 both | 0 | 0 |
| 1199 | (not previously measured) | 20, 897.2, 1159, 783.6 | 38 | | 51.6 | 24 | 0 | 0 |
| **1200** | 20, 89.8, 385, 890 | **20, 89.8, 385, 890** | 38 | 36.4 | **36.4** | 21 | 0 | 0 |
| 1440 | 20, 89.8, 385, 890 | **identical** | 38 | 36.4 | 36.4 | 21 | 0 | 0 |
| 1600 | 20, 89.8, 385, 890 | **identical** | 38 | 36.4 | 36.4 | 21 | 0 | 0 |
| 807 | 20, 676.7, 767, 919.6 | **identical** | 86 | 51.6 | 51.6 | 24 | 0 | 0 |
| 390 | 0, 229.9, 390, 1167.2 | **identical** | 86 | 51.6 | 51.6 | 24 | 0 | 0 |

1200 and up is untouched to the tenth of a pixel, which is the whole of
the desktop layout. Light at 968 is identical to dark to the tenth. Two
uncaught and zero console errors at every width in both modes.

The tab plates keep the widths they had at 968 and gain the height:

    Details 100.3 x 44   Markers 106.5 x 44   Filters 97.1 x 44
    File Info 106 x 44   History 102.2 x 44   Edit 85.4 x 44

with `padding: 13.6px ... 11.6px`, `min-height: 44px` and the label's ink
at **+0.59** from the box centre on every one, which is the panel's house
value and the figure the round-2 lane landed on at 390, 600 and 807. At
1600 the same six read 28.8 tall with `6px / 4px` and +0.60, unchanged.

The theme's own panel at 968 with the flag off: strip `28.5, 875.7, 911,
38`, tab strip `28.5, 927.7, 620, 36.4`, zero document overflow, two
uncaught. Nothing in this lane reaches it.

Shots: `shots/r3-968-before.png`, `shots/r3-968-after.png`.

---

## R4. The tag disclosure says "1 more tag"

`TagRow.tsx:396` composed the accessible name as
`rest.length + " " + MORE_LABEL.toLowerCase()` plus a clipped hook
reading `" tags"`, with no singular arm, so any scene whose fold left one
tag over announced "1 more tags". The visible text, "1 more", was always
right; it is the announced name that was not a phrase.

The heading two lines above it already does this properly, from the same
component tree, which is round-1 F7's own fix, so the disclosure takes
the same singular arm.

Read from Chrome's own accessibility tree through `PROBE_AX_SEL`, never
from the DOM, so the name is the one Chrome's name algorithm computes.
103836 at 1600, dark. The one-over case is reached the way the review
reached it, with the theme's scene-metadata switch on, which shortens the
record and lets the fold hold 23 of 24 chips.

| state | chips | name before | name after |
|---|---|---|---|
| 103836, metadata switch on | 23 of 24 | **"1 more tags"** | **"1 more tag"** |
| 103836, at rest | 21 of 24 | "3 more tags" | "3 more tags" |
| 103836, description expanded | 15 of 24 | "9 more tags" | "9 more tags" |
| 103836, performers expanded | 6 of 24 | "18 more tags" | "18 more tags" |
| 32880, at rest | 25 of 138 | "113 more tags" | "113 more tags" |

The Less side is untouched, and so are its two neighbours, read in the
same runs with each disclosure opened in turn by a real click:

    "Less of the tag list"   "More of the description"
    "Less of the description"   "More of the performers"
    "Less of the performers"

Nothing on screen moved. The visible text is `1 more`, the hook is a
1 x 1 clipped box reading ` tag`, and the button measures
`32.5, 797.1, 45.6, 20.8`, with two uncaught and no console error.

---

## R5. The section count meets the 3:1 floor in both modes

### What was wrong, and what the pixels actually said

`.refract-sp-count`, the number beside "TAGS" and beside "PERFORMERS",
carried `opacity: 0.75` over the label's own
`rgba(var(--fg-rgb), 0.42)`. From rendered pixels on 103836 at 1600:

| | ground | ink | ratio |
|---|---|---|---|
| count, dark | 39 | 107 | **2.80** |
| count, light | 254 | 174 | **2.20** |
| the label beside it, dark | 39 | 129 | 3.83 |
| the label beside it, light | 254 | 147 | 3.05 |

Both modes are under 3.9's 3:1 floor for secondary text, and the count is
the owned panel's own class with no counterpart on the theme's panel,
which is why two rounds of review left it where it was.

**Round 2's reading of the cause was wrong and it is worth correcting,
because it is the reason the fix is arithmetic rather than a guess.** It
recorded that at 10.08px and weight 600 the anti-aliased core never
reaches the declared value. The pixels say it reaches it exactly:
`0.42 x 0.75` is an effective 0.315, `39 + 0.315 x 216` is 107 and
`254 - 0.315 x 254` is 174, to the grey level, and the label at 0.42
lands on 129 and 147 the same way. What was nominal in the round-2 figure
was the GROUND: 3.87 was computed against the panel's nominal surface
rather than against the surface the count actually stands on.

### The value

Solving the floor against the real ground gives the alpha the count
needs: at least 0.4028 in dark and at least 0.4165 in light. 0.42 is the
label's own, so the answer is not a new number, it is the second dimming
going away. The count stays quieter than its label because it is 600
against 700 and sentence figures against tracked uppercase, which is the
type carrying the hierarchy rather than the alpha, and 3.5's own
discipline for a surface with six or seven size and weight pairs.

### After

| | ground | ink | ratio before | ratio after |
|---|---|---|---|---|
| count, dark | 39 | 129 | 2.80 | **3.83** |
| count, light | 254 | 147 | 2.20 | **3.05** |
| label, dark | 39 | 129 | 3.83 | 3.83 |
| label, light | 254 | 147 | 3.05 | 3.05 |

Computed `opacity` reads `1` and the colour `rgba(255,255,255,0.42)` in
dark, `rgba(0,0,0,0.42)` in light. The box is `72.7, 411.2, 14.2, 12.1`
before and after, and the panel is `20, 89.8, 385, 890` with 21 chips, a
credit-row bottom of 946.5, zero document and pane overflow and two
uncaught, unchanged.

### This one needed the theme's own declaration neutralised to measure

The lane template's warning applied exactly: **a CSS dev plugin can only
win a tie, and it cannot show a REMOVED declaration going away.** This
lane's sheet stops declaring `opacity` on that selector and the theme's
deployed copy still declares it, so the first run after the fix rendered
107 and 174 again and looked like a rule that had not landed.

The measurement therefore carries `pre-stale-count.js`, which walks
`document.styleSheets`, finds the rule on `.refract-sp-count` in the
theme's own sheet and removes the one property from it. It ADDS nothing;
it does to the live document what the overseer's deploy will do by
replacing the file. Every run above reports `__staleCount: 1`, and a run
that reported 0 would have measured the theme's build.

Shots: `shots/r5-count-light-before.png`,
`shots/r5-count-light-after.png`.

---

## R6. The confirmation focus fix, and why it is not wired on this panel

Handed to this lane after R1 to R5, from the round-4 studio and performer
reviews: in an `AlertModal` confirmation the first tab stop is Confirm,
so Tab then Enter runs the destructive action, and the answer on
`entity-pages` at `deb2191` is `pages/src/confirmFocus.ts`
(`useCancelFocus`, which focuses the footer's last button, Cancel, when a
confirmation opens and retries until it sticks).

The file was copied into `pages-scene/src`, wired to all four of the
panel's confirmations, and measured. **The measurement says the defect
does not exist on this surface and that wiring the hook creates it.** So
the copy is not in the tree, and this section is the evidence.

### The owned scene panel opens no AlertModal

Its four dialogs are Generate, Merge, Submit to Stash-Box and Delete, and
every one of them is Stash's `ModalComponent`. Read live off the open
dialog on 103836 at 1600, not from the source: each carries
`class="fade ModalComponent modal"`, and each footer reads

| dialog | footer, in DOM order |
|---|---|
| Generate | help button, `Cancel` (btn-secondary), **`Generate`** (btn-primary) |
| Submit to Stash-Box | `Cancel` (btn-secondary), **`Submit update`** (btn-primary) |
| Merge | `Cancel` (btn-secondary), **`Next`** (btn-primary) |
| Delete | `Cancel` (btn-secondary), **`Delete`** (btn-danger) |

That is `Modal.tsx`'s own order, `leftFooterButtons, footerButtons,
cancel, accept`, and it is the opposite of `Alert.tsx`'s, which is
`confirm, cancel`. **The last footer button here is the destructive one**,
so `useCancelFocus` copied verbatim focuses Delete rather than Cancel. A
one-line adaptation fixes that (`ModalComponent` is a class Stash puts on
the modal element, so it is the discriminator), and the adapted hook was
what the measurements below used.

### The base build, measured with real keys

103836 at 1600, dark, the Delete dialog opened with three real clicks,
then `PROBE_KEYS` with focus emulation on, reading `window.__swallowedOps`
after.

| keys | dialogs open after | focus after | mutations |
|---|---|---|---|
| none | 1 | the modal `div` (`tabindex="-1"`) | none |
| `Tab` | 1 | `INPUT.form-check-input` in the body | none |
| **`Tab`, `Enter`** | **1** | `INPUT.form-check-input` | **none** |
| `Enter` | 1 | the modal `div` | none |
| `Escape` | 1 | the modal `div` | none |

**Byte for byte the same with the switch off**, all five rows, including
the footer order: this is Stash's own component behaving as Stash's own
page makes it behave. Tab then Enter already does nothing, because the
first tab stop is a checkbox in the dialog body and the destructive
button is nowhere near the Enter path.

Two of the review's other expectations do not hold here either, and they
are Stash's: `Escape` does not close, because `ModalComponent` passes
`keyboard={false}`, and `Enter` alone does nothing, because focus is on a
`div`. Changing either would be Refract taking over the behaviour of
Stash's own dialog, which P4 forbids and which would make the owned panel
behave differently from Stash's page on the same dialog.

### With the hook wired, measured the same way

| keys | dialogs open after | focus after | route after |
|---|---|---|---|
| none | 1 | **`BUTTON.btn-secondary "Cancel"`** | `/scenes/103836` |
| `Tab` | 1 | **`BUTTON.btn-danger "Delete"`** | `/scenes/103836` |
| **`Tab`, `Enter`** | **0** | none | **`/`** |
| `Enter` | **0** | none | `/scenes/103836` |
| `Escape` | 1 | `BUTTON.btn-secondary "Cancel"` | `/scenes/103836` |

Focus on open is Cancel and Enter alone dismisses, which are the two
results the brief asked for. The third is the problem: **Tab moves onto
Delete and Enter activates it**, the dialog closes and the route leaves
the scene for the home page. On the performer page that does not happen
because `AlertModal` puts Cancel LAST, so Tab from it leaves the modal and
Bootstrap's focus trap pulls it back to the dialog `div`. Here Cancel is
second-to-last, so the same focus move puts the destructive button one
Tab away instead of taking it off the path.

Nothing was deleted in any of those runs. `findScene(id: 103836)` still
reads `title "Anal Sharing"` with its file path intact and the library
still holds 136,275 scenes, checked immediately after; an operation log
on every `fetch` and every XHR recorded no destroy, merge or update on
the wire, and the write guard was up throughout. What the keypress
demonstrably did was activate the dialog's accept and navigate the user
off the scene.

### The ruling this lane took

The brief's goal is that two reflexive keys cannot run a destructive
action. On this surface Stash's own dialog order already achieves that,
and the hook would undo it. So `pages-scene` does not carry a copy: an
inert module is the 10.3 case, and a wired one is a regression measured
at the keyboard.

**What the overseer should decide.** The two shapes want one rule, and it
is not "focus the last footer button". The rule that holds for both is
*put the keyboard on Cancel only where doing so also takes the accept off
the Enter path*, which is true when Cancel is the last focusable in the
dialog and false when it is not. If `confirmFocus.ts` becomes the shared
module the ledger already asks for, that is the shape it wants, and this
panel would then take it and be a no-op today rather than carrying a
per-lane decision. The one-line `ModalComponent` discriminator measured
here is in this log for whoever writes it.

---

## After all five

Everything below was measured on the final build, with all five fixes in
and R6's experiment reverted, so nothing here is carried forward from the
phase that made it. `pages-scene/dist/refract-scene.js` `8416d38c0d2a`,
`pages-scene/dist/refract-scene.css` `f9981251fa98`. Every run reports
`patchDropped: 1`.

### R1 still holds with R2 to R5 in

Five Edit round trips on 103836 at 1600, dark, real clicks:

| | trip 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| rating group children | 3 | 3 | 3 | 3 | 3 | 3 |
| favourite heart | 1 | 1 | 1 | 1 | 1 | 1 |
| visible strip controls | 9 | 9 | 9 | 9 | 9 | 9 |
| panels / marquees / hosts | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 |
| chips | 21 | 21 | 21 | 21 | 21 | 21 |
| nodes under `.scene-tabs` | 473 | 471 | 471 | 471 | 471 | 471 |
| `document.body` children | 13 | 13 | 13 | 13 | 13 | 13 |
| uncaught | 2 | 2 | 2 | 2 | 2 | 2 |

And the Merge round trip: at rest 3 children and the heart present,
during the hand-over **0 nodes in our subtree, 0 painted, 0 of 2,560
pointer-grid hits** with `.modal.show` 1 and `refract-owned-scene` absent,
and 3 and present again at 1.5s and 4.5s after Cancel.

### Widths and modes

103836, dark, cold loads:

| width | panel | strip | tab strip | chips | credit bottom | doc overflow | pane overflow | uncaught |
|---|---|---|---|---|---|---|---|---|
| 390 | 0, 229.9, 390, 1167.2 | 2, 333.9, 386, 86 | 2, 433.9, 386, 51.6 | 24 | 1369.0 | 0 | 0 | 2 |
| 600 | 0, 527.8, 600, 930.1 | 2, 631.8, 596, 86 | 2, 731.8, 596, 51.6 | 24 | 1429.8 | 0 | 0 | 2 |
| 807 | 20, 676.7, 767, 919.6 | 28.5, 785.2, 750, 86 | 28.5, 885.2, 620, 51.6 | 24 | 1549.8 | 0 | 0 | 2 |
| 968 | 20, 767.3, 928, **827.6** | 28.5, 875.8, 911, 38 | 28.5, 927.8, 620, **51.6** | 24 | 1548.3 | 0 | 0 | 2 |
| 1440 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 | 21 | 946.5 | 0 | 0 | 2 |
| 1600 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 | 21 | 946.5 | 0 | 0 | 2 |

Light at 390, 968 and 1600 is identical to dark to the tenth. 968 is the
only row that moved in this round, and R3 is why.

### Hit bands on the final build

| | vertical | horizontal |
|---|---|---|
| 968 dark | **47 of 47** | 45 of 47 |
| 968 light | **47 of 47** | 45 of 47 |
| 390 dark | 47 of 47 | 45 of 47 |
| 390 light | 47 of 47 | 45 of 47 |

The two horizontal misses at every one of those are the deliberately
overlapping avatars.

### The sparse cases

103836 is the only scene this round changed the geometry of. The five
sparse fixtures read exactly what the round-2 log recorded, at 1600 dark:

| scene | invitation | chips | faces | record | credit slot | pane overflow |
|---|---|---|---|---|---|---|
| 17189 (nothing) | **shown** | 0 | 0 | 38.5, 358.1 | absent | 0 |
| 2149 (a performer only) | absent | 0 | 1 | 38.5, 276.1 | 38.5, 305.2 | 0 |
| 10050 (a description only) | absent | 0 | 0 | 38.5, 368.9 | absent | 0 |
| 17783 (1 tag, 1 performer) | absent | 1 | 1 | 38.5, 369.1 | 38.5, 398.2 | 0 |
| 63572 (4 markers) | absent | 3 | 1 | 38.5, 369.1 | 38.5, 398.2 | 0 |

One panel, one marquee, zero document overflow and two uncaught on all
five.

### Nothing was written

After the whole matrix, `{ configuration { ui } }` on :9998 holds **52**
`refract` keys and not one of them is an `own*`, a `webgl*` or a
`hideSceneMeta`; `refract.lightMode` and `refract.liteMode` both read
`"0"`, which is what they held before. 103836 reads `title "Anal
Sharing", rating100 null, o_counter 0, play_count 0, organized false` with
its file path intact; 17783 reads `rating100 100, o_counter 3,
play_count 2`; 32880 and 186179 are untouched; the library still holds
136,275 scenes. The only entity mutation any run fired was R1's guarded
Save, swallowed with its body recorded, and the only other swallowed
operations on any run are stash-tv's `ConfigurePlugin` and the theme's own
`configureUISetting`, both of which the ledger already records.

Both dev plugins were removed at the end of the lane.

## What the overseer should know

1. **`css/07_scene_details.css` is touched by this lane**, once, by R3:
   the `@media` query around the tab's padding restatement goes from
   `max-width: 820px` to `max-width: 1199.98px`. It has to deploy with
   this bundle, or at 968 the active tab's label sits 7px above a 44px
   plate. It is a widening of an existing block, so deploying it early is
   harmless.
2. **A CSS dev plugin must ship the whole tail of the theme's CSS list**,
   not just the sheet the lane changes. See the note at the top of this
   log: a lone copy of 07 also beats `12_mobile.css` and the panel
   measures 0 x 0 at 390. This belongs in the lane template.
3. **`pre-stale-count.js`** is the pattern for measuring a REMOVED
   declaration: strip the property from the theme's own rule in
   `document.styleSheets` rather than adding a competing one, and have
   the run report how many it stripped. R5 could not have been measured
   without it.
4. **The standby stage is now in two shapes and wants one module.** The
   performer page's stage is a `display: contents` wrapper; this one is
   the panel's own root, inserted beside a marker, because
   `.row:has(> .scene-tabs)` selects it by position. When the module is
   unified, the stage element and how it is inserted are the parameters.
   The ledger row is updated.
5. **The confirmation focus fix is not wired here and R6 says why**, with
   the keyboard measurements on both builds. The rule the two shapes
   share is not "focus the last footer button"; it is "focus Cancel only
   where that also takes the accept off the Enter path". That is a ruling
   for whoever writes the shared module.
6. **The bottom dock still has no bottom inset at 600 and 807**, which is
   the review's own pre-existing finding. At 600 it covers the credit
   disclosure outright: the control reads a 0.00 band on both axes, and
   it reads 0.00 on the branch base in the same window, so it is not this
   round's. It is what keeps 600 at 46 of 47 vertical.

---

## Re-verified against the overseer's mid-lane redeploy

The deploy directory is shared and it changed under this session. The
lane started against `FULL TREE 5ce3b53 (v1.25.0 candidate after fix
round 3)`, and at 09:27 the overseer deployed `FULL TREE 067f291
(v1.25.0 candidate after fix round 4, scene panel lane pending)`, which
moved `refract.js` (`ca92f4134aac` to `e838a1ef4ecb`),
`css/08_misc_mid.css`, `css/12_mobile.css` and `css/14_light.css`.
`css/07_scene_details.css` is unchanged in it, so this lane's one edit to
07 still applies cleanly on top.

That matters twice. The CSS dev plugin carries the whole tail, so until
this point it was shadowing the theme's `12_mobile.css` and
`14_light.css` with this lane's older copies; and `refract.js` is the
theme's own injectors, the operations-menu overlay and the tier chip,
none of which this lane can pin.

So the whole headline set was re-run with the dev plugin rebuilt to take
**the 19 sheets this lane does not own from the LIVE deploy** and only 07
and `refract-scene.css` from the tree, against the live
`refract.js e838a1ef4ecb`. Every number reproduces:

| | measured against 5ce3b53 | measured against 067f291 |
|---|---|---|
| panel at 390, dark and light | 0, 229.9, 390, 1167.2 | **identical** |
| panel at 968, dark and light | 20, 767.3, 928, 827.6 | **identical** |
| panel at 1600, dark and light | 20, 89.8, 385, 890 | **identical** |
| strip / tab strip at all three | 86/51.6, 38/51.6, 38/36.4 | **identical** |
| chips, credit bottom, overflow, errors | 24/1369.0/0/0/2, 24/1548.3/0/0/2, 21/946.5/0/0/2 | **identical** |
| R2 specification line, dark | 4.04, 4.04, 3.99 | **4.04, 4.04, 3.99** |
| R2 specification line, light | 16.20, 16.20, 15.64 | **16.20, 16.20, 15.64** |
| R5 count, dark and light | 3.83 and 3.05 | **3.83 and 3.05** |
| R5 label, dark and light | 3.83 and 3.05 | **3.83 and 3.05** |
| R3 hit bands at 968 and 390 | 47 of 47 and 45 of 47 | **identical** |
| R1 five Edit round trips | 3 / 1 / 9, 471 nodes, 2 uncaught | **identical** |
| R4 accessible name, one tag over | "1 more tag" | **"1 more tag"** |

`patchDropped: 1` on every one of those runs, so each measured this
lane's copy of `ScenePage` and not the theme's.
