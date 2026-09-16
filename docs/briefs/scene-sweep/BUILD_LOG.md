# scene-sweep

Lane `scene-sweep`, worktree `C:\Users\ethork\Projects\stash-refract-scenesweep`,
branch `scene-sweep` from `entity-pages` at 4d9cbae. Probe port 9241,
`PROBE_LANE=scene-sweep`.

The report, in the author's words, looking at the owned scene page in a narrow
window: "a lot more to fix here ... everything breaks on different view ports,
scrape with does not do anything and does not bring up any modal".

Two faults, both the owned page's own. The first is a hook that hands the page
back mid-request and eats every scrape, every save and every scraper reload.
The second is a line break in the action bar keyed to a viewport number that
does not describe the constraint it was written for, so the bar collapsed into
two rows at six widths where one row fits with room to spare. Everything else
the sweep found is either already on the ledger, present on the theme's own
page as well, or measured and correct.

## The rig

Probe 9241 (another lane held 9240). `tools/measure/probe.js` and `stamped.sh`
copied into `...\scratchpad\ss\` with 9223 changed to 9241. One
`PROBE_PRESCRIPT` path through `stamped.sh`'s `PROBE_EXTRA_PRESCRIPT`, always
starting with `scratchpad\pre-all.js` (errors, console capture, the write guard
over fetch and XHR) and a locked seed that writes `refract.ownScenePage`
explicitly and pins it through the server pull (`pre-own-on.js` / `pre-own-off.js`,
which also wrap `Storage.prototype.setItem` so the pull cannot overwrite it).

**One change to the lane's own copy of probe.js, and it matters.** The shared
probe's resize steps set `mobile: width < 600`, which puts Chrome into touch
emulation: overlay scrollbars, `pointer: coarse`, `hover: none`. Every width in
this report is a desktop browser window, which is what the author has, so this
copy takes `PROBE_NO_MOBILE=1` and emulates none of it. The difference is not
cosmetic: under touch emulation the page has no 15px scrollbar, the toolbar is
15px wider, and the action bar reads as two rows at 390 where a real desktop
window at 390 gives three. Every number below was taken with
`PROBE_SCROLLBARS=1` and `PROBE_NO_MOBILE=1`.

Auth proxy on :9998 was already up. Zero console errors of ours on every run;
the two page errors that appear in every run
(`data.data.findScene.performers is not iterable` from
`stashUserscriptLibrary7dJx1qPFork`) are another plugin's and are present with
the switch off too. After the lane, `{ configuration { ui } }` holds 53
`refract` keys and **no `own*` key at all**, so nothing was written to the
server. The write guard swallowed exactly one operation across every run, a
`ConfigurePlugin` for `stash-tv`, which is another plugin's own boot write.

### Two dev plugins, and why the CSS one needed help

The theme already ships `pages-scene/dist/*`, so two copies of this bundle load.

- `zz-scenesweep-dev` (JS), id sorts after `refract`, so it loads first and its
  `patch.instead("ScenePage")` wins. Every run carried a prescript that wraps
  `patch.instead`, keeps the first registration per name and reports the source
  of each one it drops. Every run in this log reports
  `KEPT .../plugin/zz-scenesweep-dev/javascript` and
  `drop .../plugin/refract/javascript:24864`, so no number here was taken from
  the theme's older copy.
- `aa-scenesweep-css-dev` (CSS), id sorts before `refract`, so it loads last and
  wins ties. It carries only `refract-scene.css`, which is the only sheet this
  lane changes, and other lanes are live.

**A CSS dev plugin cannot show a deleted rule going away, and this lane deletes
one.** Stash concatenates a plugin's whole CSS into ONE sheet served at
`/plugin/<id>/css`, so the theme's copy of `refract-scene.css` is 4,503 rules
deep inside `/plugin/refract/css` and cannot be disabled without taking the
theme with it. A first "after" run read 390 and 480 correctly (the new 16px
radius applied) and 530 to 807 unchanged, because the theme's own
`@media (max-width: 820px)` block was still forcing the break. So the run strips
those rules out of the theme's sheet by hand
(`pre-strip820.js`: walk `document.styleSheets`, find the media rule whose
`conditionText` names 820px, delete the rules whose selector contains
`.refract-sp .scene-toolbar`, and report what was removed). Every after-run
prints:

```
strip: {"removed":["...adv-favourite-btn","...scene-toolbar::after","...scene-toolbar"],
        "sheet":"http://127.0.0.1:9998/plugin/refract/css","done":true}
```

Both dev plugins were removed at the end of the lane and `reloadPlugins` run.

### Entities

| id | why |
|---|---|
| 120480 | the author's scene: Household Fantasy, 10 tags, 1 performer, 1 URL, no queue, no groups, no galleries. Six tabs |
| 146005 | **the only scene in this library with a gallery**, and there is none with a group, so seven tabs is the widest strip that exists here. That is the same count as the author's screenshot |
| 2645, 58961 | rated 100 and 96, used only to measure the tier chip at its longest labels |

---

## 1. Scrape with: the diagnosis

### It is not the menu

Measured on the owned page, a real pointer click on the toggle, at 1440 and at
570. The menu opens correctly at both:

| | 1440 | 570 |
|---|---|---|
| toggle hit test | `button.dropdown-toggle.btn.btn-primary` [IS TOGGLE] | same |
| `aria-expanded` after the click | false to **true** | false to **true** |
| `.dropdown-menu` | `show`, `display: block`, `visibility: visible`, `opacity 1`, `z-index 1045`, **8 items** | same, 8 items |
| menu rect | 76.7,357.6 250x300 | 268.2,515.9 250x300 |
| focus after the click | `input.clearable-text-field` (the menu's own filter) | same |
| console errors | 0 of ours | 0 of ours |

Shot: `shots/scrape-menu-570.png`. Nothing in the theme's or the bundle's CSS
clips, hides or reorders it; the menu is a plain react-bootstrap `Dropdown.Menu`
rendered inline inside `div.scraper-menu` (NOT portalled), and its ancestor
chain up to `.tab-content` is `overflow: visible` at 570 and clips nothing at
1440 either. `mountOnEnter` / `unmountOnExit`, `confirmFocus.ts` (which does not
exist in this bundle) and `useHandBack.ts`'s Escape guard were all ruled out by
this run: the click reaches Stash's own element and Stash opens its own menu.

### It is the hand-back, and it fires on the scraper's own loading state

`SceneEditPanel.tsx:620` at v0.31.1:

```jsx
if (isLoading) return <LoadingIndicator />;
```

`setIsLoading(true)` opens six paths, every one a control on the row the author
was looking at: `onScrapeClicked` (Scrape with...), `onScrapeSceneURL` (the
Scrape button on each URL row), `scrapeFromQuery` (picking a scene in the search
dialog), `onReloadScrapers` (the refresh button inside the scraper menu),
`onSave` and `onSaveAndNewClick` (lines 297, 330, 351, 384, 576). In every one
the **form unmounts for the duration of the request**.

`useHandBack.ts`'s selector was `.modal.show, .scene-tabs .tab-pane.active form`.
Its contract is appear-then-go: once Stash's surface has been seen, its
disappearance means the user closed it and the owned panel takes the page back.
A form that unmounts for a spinner is indistinguishable from a form that closed.

Measured on **Stash's own page** (switch "0", so nothing of ours is mounted),
scene 120480 at 1440, a 16ms sampler, picking StashDB:

| t (ms) | active pane's children | form | `.LoadingIndicator` | `.modal.show` |
|---|---|---|---|---|
| 0 | `div#scene-edit-details` | 1 | 0 | 0 |
| 19 | `div.LoadingIndicator` | **0** | **1** | 0 |
| 472 | `div#scene-edit-details` | 1 | 0 | 0 |
| 520 | `div#scene-edit-details` | 1 | 0 | **1** (Scene Scrape Results) |

Measured on the **owned page**, same scene, same width, same click:

| t (ms) | form | `refract-owned-scene` |
|---|---|---|
| 1208 | 1 | absent (handed over) |
| **1323** | **0** | **BACK** |

115ms, one sample. No dialog ever appeared, at 1440 or at 570. That is the whole
of "scrape with does not do anything and does not bring up any modal": the menu
did open, the scraper did run, and the page ate the answer.

### The fix

`pages-scene/src/scene/useHandBack.ts`, one selector:

```
".modal.show, .scene-tabs .tab-pane.active form,
 .scene-tabs .tab-pane.active > .LoadingIndicator"
```

Scoped to the active pane's **direct child**, because that is exactly what
`SceneEditPanel` returns while loading, and because no other panel this strip
mounts can produce one: of `SceneMarkersPanel`, `SceneHistoryPanel`,
`SceneVideoFilterPanel`, `SceneFileInfoPanel`, `SceneGroupPanel`,
`SceneGalleriesPanel` and `QueueViewer`, none renders a `LoadingIndicator` at
all (`git grep -l LoadingIndicator v0.31.1 -- components/Scenes/SceneDetails/`
returns `Scene.tsx`, `SceneCreate.tsx`, `SceneEditPanel.tsx`, `OCounterButton.tsx`
and `SceneQueryModal.tsx`, and `GalleryViewer`'s is nested inside its own
wrapper). A markers or history panel loading its query therefore still reads as
"gone" and still hands back at once.

**No timer was added with it**, and the measurement is why: the swap is atomic
(t=19 reads form 0 AND LoadingIndicator 1 in the same 16ms sample) and the form
is back 48ms BEFORE the dialog opens, so there is no window a settle would
cover and a settle would only delay the honest return.

### After, exercised end to end without writing

Owned page, scene 120480, real pointer clicks, at 1440, 570 and 530:

| step | 1440 | 570 | 530 |
|---|---|---|---|
| Edit tab | hands over, form mounts | same | same |
| Scrape with... | menu, 8 items | menu, 8 items | menu, 8 items |
| StashDB | form to `LoadingIndicator` at t=1265 | t=1264 | t=1265 |
| | form back t=2155 | t=1657 | t=1783 |
| | **`.ModalComponent.modal.show`, "Scene Scrape Results", Cancel and Apply** t=2253 | t=1723 | t=1844 |
| `refract-owned-scene` across the whole sequence | **never returns** | never | never |
| Cancel | modal 0, form still 1, page still handed over | same | same |
| swallowed writes | 1, and it is `stash-tv`'s `ConfigurePlugin` | same | same |

Shot: `shots/scrape-dialog-1440.png`. Nothing was applied; Cancel was the only
button used.

### The other two controls on that row

- **The search-icon button** is a second `ScraperMenu` whose `onScraperClicked`
  is `onScrapeQueryClicked`, which sets no loading state. Exercised at 570: its
  menu opens with 7 queryable scrapers, StashDB opens
  `.ModalComponent.modal.show` titled **"Scene Scrape Query"**, Cancel closes it
  and the form is still there with the page still handed over. It was already
  working, and the fix does not change it. Picking a scene inside it calls
  `scrapeFromQuery`, which DOES set the loading state and is covered.
- **The URL-row Scrape buttons** (`button.scrape-url-button`, title "Scrape")
  are `disabled: true` on this scene, because no installed scraper claims
  `manyvids.com` and `urlScrapable()` returns false. Correct behaviour, and it
  means the path could not be exercised here. It calls `onScrapeSceneURL`, which
  is one of the six `setIsLoading` sites, so it is covered by the same fix and
  by the same evidence. Listed under "not exercised".

### Focus after Cancel

`document.activeElement` is `body` after the scrape dialog closes, not the
control that opened it. That is Stash's own `ModalComponent` behaviour and reads
the same on Stash's own page; it is not this bundle's to fix from here.
Ledgered.

---

## 2. The sweep

Fourteen widths, `390 480 530 570 620 700 767 807 900 1000 1100 1200 1350 1440`,
at 1000 tall, owned page and the theme's page (switch "0") on the same scene, a
screenshot and an element audit at each. Audit covers the player and scrubber,
the marquee, the action bar and every child of it, the tab strip and every tab,
the tag row, horizontal overflow, elements leaving the viewport, hit targets and
text contrast.

**On hit targets**: the 44px floor in this panel is applied as a transparent
`::after` overlay, so the drawn box is small on purpose and
`getBoundingClientRect` is the wrong test. The audit hit-tests a point 21px
above and 21px below each control's centre with `elementFromPoint` and asks
whether the browser still resolves the control. That is the honest test and it
is what the table below counts.

### The findings

| W | element | what | cause | fixed / ledgered |
|---|---|---|---|---|
| 390-807 | action bar | 86px and two lines (121px and three at 390), rating alone on line one, controls left-aligned on line two, all inside a 9999px pill with an empty right half. The theme's own page is 38px and one line at every width | `cascade.css`'s `@media (max-width: 820px)` forces a `flex-basis: 100%` break item. Its own arithmetic is about the STRIP's width, and below 1200 the strip is the page width, so at 620-807 it breaks a row 601-748px wide that needs 451 | **FIXED**, edge moved to 519.98 from measurement |
| 390-519 | action bar | still wraps, and wore the pill silhouette and a left-aligned second line | the same block | **FIXED**: `--radius` and right-aligned lines |
| 390 | action bar | three lines, the kebab orphaned | arithmetic: six control groups need 364.9px of room (4 x 44 round buttons + 92.7 + 96.2 counter boxes) in a 351px content box | **LEDGERED**, unchanged from before, now right-aligned in a rectangle |
| all | action bar break edge | a viewport number standing in for the toolbar's own width; a library with one more injected button in the strip moves the real edge and this one does not follow. The author's own two shots show it (at ~530 the row breaks with the Advanced Rating heart present and fits in the Edit shot where it had not been injected yet) | no container query in this codebase | **LEDGERED** |
| 390-570 | tab strip, 7 tabs | **not a fault.** `scrollWidth == clientWidth` at 390, 480, 530 and 570; the last tab's right edge is 58 to 238px INSIDE the strip's. All seven tabs fully visible, active tab always in view | the strip fits | verified, no change |
| 390-1199 | tab strip | `overflow-x: auto`, `flex-wrap: nowrap`, `scrollbar-width: auto`, `scrollbar-color: auto`, `(hover: hover) and (pointer: fine)` matches | the `performer-narrow-fixes` rule in `css/12_mobile.css` DOES reach `.scene-tabs` | verified, no change |
| 767, 807, 900 | tab strip, tag links, "More" | 5 to 11 controls whose lower hit point lands on `a.refract-dock-item` | the bottom dock is fixed chrome over the viewport's last 81px and the strip lands in that band at some widths on BOTH builds | **LEDGERED** (already on it: owned-pages LEDGER, scene panel, the review5-scene N4 residue). One 60px scroll clears it |
| 390-1100 | tag row | `column-gap: 15px`, `row-gap: 9.3px` against the chip recipe's `--gap-xs` (4.2px) at 1200+ | **not a fault.** `responsive.css:258` states the measurement: at a 34.7px chip and a 4.2px gap the pitch is 38.9 and each row's 44px overlay reaches into the row above, so every chip measured 38.5. The chips keep their size and the ROW gains the difference. Restoring 4.2px would put every tag chip back under the floor; the hit audit passes at 530 with 0 short | verified, kept. The two values are off the 3.6 gap scale, which is **LEDGERED** |
| all | `.st-tier-name`, `.refract-sp-label`, `.refract-sp-count`, `.refract-sp-tag-n`, `.refract-sp-date/fps/res` | computed contrast 3.49 to 4.29, under 4.5 | the micro-type recipe. The theme's own page reads the same 12 to 14 items at the same widths, so this is shared type colour and not the owned page's | **LEDGERED**, foundations |
| 1200+ | everything | 20 controls "short" | expected: the touch floor's query ends at 1199.98 by design (`responsive.css`, and the reasoning is in that file) | not a fault |
| all | horizontal overflow | `documentElement.scrollWidth - innerWidth` is 0 or -15 (the scrollbar) at every width on both builds; no element in the panel leaves the viewport at any width | | none |
| 530, all tabs | Details, Markers, Filters, File Info, History panes | no horizontal overflow, `scrollWidth == clientWidth`, nothing off-viewport | | none |

### The action bar, before and after

Owned page, scene 120480. `H/lines` is the toolbar's height and the number of
line boxes its children occupy. `ctrlR` is the right edge of the rightmost
control, `tbR` the toolbar's right edge, so `gap` is how far the controls sit
inside the bar.

| W | before H/lines | after H/lines | after radius | chip left | ctrlR | tbR | gap |
|---|---|---|---|---|---|---|---|
| 390 | 121 / 3 | 121 / 3 | **16px** | 12 | 363 | 373 | 10 |
| 480 | 86 / 2 | 86 / 2 | **16px** | 12 | 453 | 463 | 10 |
| 530 | 86 / 2 | **38 / 1** | 9999px | 12 | 503 | 513 | 10 |
| 570 | 86 / 2 | **38 / 1** | 9999px | 12 | 543 | 553 | 10 |
| 620 | 86 / 2 | **38 / 1** | 9999px | 12 | 593 | 603 | 10 |
| 700 | 86 / 2 | **38 / 1** | 9999px | 12 | 673 | 683 | 10 |
| 767 | 86 / 2 | **38 / 1** | 9999px | 12 | 740 | 750 | 10 |
| 807 | 86 / 2 | **38 / 1** | 9999px | 38.5 | 754 | 764 | 10 |
| 900 | 38 / 1 | 38 / 1 | 9999px | 38.5 | 847 | 857 | 10 |
| 1000 | 38 / 1 | 38 / 1 | 9999px | 38.5 | 947 | 957 | 10 |
| 1100 | 38 / 1 | 38 / 1 | 9999px | 38.5 | 1047 | 1057 | 10 |
| 1200 | 38 / 1 | 38 / 1 | 9999px | 38.5 | 377 | 387 | 10 |
| 1350 | 38 / 1 | 38 / 1 | 9999px | 38.5 | 377 | 387 | 10 |
| 1440 | 38 / 1 | 38 / 1 | 9999px | 38.5 | 377 | 387 | 10 |

Every width from 530 up now reads the way 900 and 1440 always did, and `gap` is
10 at all fourteen: the controls end the same distance inside the bar whether
the bar is 373px wide or 1057.

**1440 before and after are identical**, which is the point: `shots/before-1440.png`
and `shots/after-1440.png`, toolbar `28.5,223.9 358x38`, one line, pill, chip at
38.5, controls ending at 377 against the toolbar's 387.

Narrow shots: `shots/before-530.png` against `shots/after-530.png` (the author's
width, 86px two-row pill to a 38px one-row pill),
`shots/before-570.png` / `shots/after-570.png`,
`shots/before-807.png` / `shots/after-807.png`,
`shots/before-390.png` / `shots/after-390.png` (the pill becomes a rectangle and
the lines right-align). `shots/after-tab-filters-530.png` is the Filters tab at
the author's width with the fix in: one-row action bar, all seven tabs visible,
the pane clean.

### Why two rows and not a scroll row or the rating leaving the pill

The brief offered three shapes. The measurement chooses.

- **The desktop reference is one row**, rating left, controls right, and the
  theme's own page draws that at every width including 390. Whatever the narrow
  shape is, it should be that shape folded, not a different one. That rules out
  moving the rating out of the bar: it would make the narrow page a different
  design from the wide one for no gain, and 6.7 makes the tier chip a readout
  that belongs with the controls it qualifies.
- **A scroll row loses nothing but hides something.** P6 says reachable beats
  visible, so it is legal, but it costs a gesture at every width below the edge
  and the row only overflows by 13.9px at 390 and not at all from 480 up. Paying
  a permanent scroll for a 13.9px overrun at one width is the wrong trade.
- **Two rows loses nothing at all**, which is why the earlier lane chose it. The
  only thing wrong with it was when it happened and what it looked like. So the
  fix is the edge and the silhouette, not the shape: 6.18 gives the pill to a
  single floating chooser and 6.23 makes the silhouette the type signal, so a
  bar that has become a block takes the panel's rectangle, and the wrapped lines
  keep the desktop's rating-left, controls-right arrangement.

---

## What changed

| file | what |
|---|---|
| `pages-scene/src/scene/useHandBack.ts` | the hand-back selector, plus the comment carrying the measurement |
| `pages-scene/src/styles/cascade.css` | the wrap block's media edge 820 to 519.98, plus `border-radius: var(--radius)`, `justify-content: flex-end` and an auto right margin on the tier chip |
| `pages-scene/dist/refract-scene.js`, `pages-scene/dist/refract-scene.css` | rebuilt (`tsc --noEmit` clean, vite build clean) |

**No shared theme CSS was changed.** Nothing under `pages/`, `grid*/`,
`css/`, or `refract.js`. `node --check refract.js` passes (untouched). Brace
balance: `cascade.css` 22/22, `responsive.css` 35/35, `scene.css` 56/56,
`dist/refract-scene.css` 113/113. Every `!important` added beats a named rule:
`07_scene_details.css:2654` for the radius and `07_scene_details.css:2622` for
`justify-content`, and both are named in the comment beside them.

Commits on `scene-sweep`:

- `ecbd332` Keep the page handed over while Stash's edit panel is loading
- `81c897d` Collapse the scene action bar only where one line cannot fit

## Not exercised

- **A queue.** No run reached a scene with a populated queue, so the Queue tab
  in the author's screenshot was never on screen here. Scene 146005's seven tabs
  is the same count and was used instead; the strip fits at every width tested
  and the queue tab would make it eight, which is untested.
- **A group tab.** No scene in this library has a group
  (`groups: NOT_NULL` returns 0 of 148k), so `SceneGroupPanel` was never
  mounted.
- **The URL-row Scrape button.** Disabled on every URL this scene has, because
  no installed scraper claims `manyvids.com`. Its handler is one of the six
  `setIsLoading` sites and is covered by the fix by construction, not by
  measurement.
- **Save.** `onSave` is the same defect and the same cure, but exercising it
  means a `sceneUpdate`, which the guard swallows, so the post-save path could
  not be watched honestly. The loading window is identical in the source
  (`SceneEditPanel.tsx:297`).
- **Light mode and the other seven accents.** This lane measured dark, purple
  only. Nothing it changed introduces a colour; `--radius` is a shape token.
- **A real touch device**, and Firefox. The fix is a media query on width alone,
  so neither should differ, but neither was run.
- **A rated scene at the narrow widths end to end.** Scenes 2645 and 58961 were
  loaded only to measure the tier chip's width at its longest labels
  (PERFECT 5 92.70, LEGENDARY 4.8 120.70 at 530); the full sweep ran on 120480,
  which is UNRATED at 75.30.

## Residue, for the ledger

1. **The action bar's break edge is a viewport number standing in for the
   toolbar's own width.** 519.98 is right for this library's strip
   (heart, organised, grid, multiView, two counters, kebab) and the widest tier
   label. One more injected button moves the real edge up by 44px and the query
   does not follow; one fewer and the bar breaks 44px earlier than it needs to.
   The author's own screenshots are the demonstration. The standing cure is a
   container query on `.scene-toolbar`, which this lane did not take because
   `container-type: inline-size` also creates a stacking context on the element
   that holds the operations menu, and that needed a measurement of its own.
2. **At 390 the strip cannot hold this library's six control groups on two
   lines.** They need 364.9px of room in a 351px content box, so the kebab takes
   a third line. Right-aligned and in a rectangle now, but still three lines.
   Curing it means either a smaller horizontal floor for the counter pair (which
   is a floor change, not a layout one) or a scroll row.
3. **The tag row's gaps are off the 3.6 gap scale**: `column-gap: 15px` and
   `row-gap: 9.3px`, both derived from the 44px overlay arithmetic rather than
   from the ladder. Correct and measured, but they are two literals the scale
   does not contain.
4. **Micro-type contrast.** `.st-tier-name` 3.49 to 3.94, `.refract-sp-label`
   and `.refract-sp-count` 3.90 to 4.08, `.refract-sp-tag-n` 4.29,
   `.refract-sp-date/fps/res` 4.26, computed over the composited panel
   background. The theme's own page reads the same items at the same numbers, so
   this belongs to the shared type colour recipe and to foundations, not here.
5. **Focus after Stash's scrape dialog closes** goes to `body`, not to the
   control that opened it. Stash's own `ModalComponent`; the same on Stash's
   page.
6. **The shared probe's resize steps force touch emulation below 600.** Every
   lane measuring a narrow DESKTOP window through `PROBE_RESIZE` or a `resize`
   action has been reading overlay scrollbars and a coarse pointer. This lane
   added `PROBE_NO_MOBILE` to its own copy; the shared `tools/measure/probe.js`
   still does not have it, and `tools/` is a junction, so the change did not
   follow the worktree. Worth the overseer's attention.
