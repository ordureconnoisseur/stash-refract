# Owned scene panel: fix round 4

The three findings in `docs/briefs/review4-scene/REVIEW.md` (lane
`review4-scene`), fixed and measured. Worktree
`Projects\stash-refract-scenefix4`, branch `scene-fixes-4`, off
`entity-pages` at `e7f7c81`.

Everything is in `pages-scene/src` with `pages-scene/dist` rebuilt and
committed beside it, plus rows in `docs/briefs/owned-pages/LEDGER.md`.
`refract.js` is not touched, and neither is any file in `css/`.

## Environment

| Fact | Value |
|---|---|
| Stash | v0.31.1, through the auth proxy on :9998, the real database |
| Deployed build measured against | `FULL TREE 3179d2b entity-pages (overseer, v1.25.0 candidate after fix round 4, complete)`; every file this surface loads compared with `\r` stripped and identical to the tree: `refract.js` `e838a1ef4ecb`, `css/07_scene_details.css` `8f784bda30a5`, `css/12_mobile.css` `b6e29423b18f`, `css/14_light.css` `65677f67bbd9`, `pages-scene/dist/refract-scene.css` `f609bab866da` |
| Probe port | 9254, `PROBE_LANE=scene-fixes-4`, private copies of `probe.js`, `stamped.sh` and `entity/` with 9223 changed to 9254 and nothing else |
| Write guard | the shared `pre-guard.js` on every run; it now covers `sceneMerge` and `scenesDestroy`, so this lane needed no widening of its own |
| Flag seeding | `pre-ownScenePage-on.js` / `-off.js` explicitly on every run; every run asserts `body.refract-owned-scene` |
| Scenes | 103836 (24 tags, 2 performers, a description) |

**One dev plugin, not two.** `refract-scenefix4-dev` sorts after `refract`
and so loads FIRST, which makes this lane's `ScenePage` override the outer
one; its companion prescript `pre-onepatch.js` drops any LATER registration
of `ScenePage`, and **every run in this log reports it dropped exactly
one**, which is how a run proves it measured this lane's copy and not the
theme's. There is no CSS dev plugin because this lane changes no CSS: the
deployed `pages-scene/dist/refract-scene.css` is byte-identical to the tree
(`f609bab866da`), so there is no tie for a stylesheet to win and the
whole-tail rule in the lane template does not arise. The deploy script
asserts that identity, and the identity of `refract.js` and the three theme
sheets this surface loads, before every deploy; a run against a drifted
deploy fails rather than reporting numbers.

The theme's own deploy directory was never written.

---

## N2. The stage sheds the theme's transient chrome on the way out

Taken first and alone, because it is the one that looks like the theme has
crashed.

### The reproduction, with real clicks

103836, dark, switch on. Three real clicks through `PROBE_ACTIONS`:
`#operation-menu`, then `.st-op-menu-item` nth 5 ("Merge..."), then
`.modal.show button.btn-secondary` nth 1 ("Cancel"). Then a fourth click on
the Markers tab, and two more on the kebab.

At 1600, before:

| | at rest | menu open | during the hand-over | **after Cancel** | +1.5s | click Markers |
|---|---|---|---|---|---|---|
| `.st-op-menu-overlay` | 0 | 1 | 1 | **1** | **1** | 0 |
| painted `.st-op-menu-item` | 0 | 7 | 7 | **7** | **7** | 0 |
| `.dropdown-menu.show` | 0 | 1 | 0 | 0 | 0 | 0 |
| `#operation-menu` `aria-expanded` | false | true | false | false | false | false |
| nodes under `.scene-tabs` | 473 | 482 | 744 (Stash's) | **480** | **480** | 471 |
| active tab | Details | Details | Details | Details | Details | **Details** |

The overlay after Cancel measures `21, 90.8, 373, 888`, which is the panel.
`document.elementFromPoint` at the Details tab, the Markers tab, the kebab
and the title all return `DIV.st-op-menu-overlay`. The click on Markers is
spent dismissing the overlay and the tab does not change. Byte for byte the
review's own table, so the fault is this build's and not the review's rig.

At 390 (in a 1200-tall window), before: 486 nodes at rest, `ov 1` and seven
painted items after Cancel at 493 nodes, the same four foreign hits, and the
Markers click again spent on the dismissal.

### The mechanism

`.st-op-menu-overlay` is `refract.js`'s own centred operations menu
(`initOperationMenuOverlay`), appended with `panel.appendChild(overlay)`
where `panel` is `.scene-tabs`. `.scene-tabs` is this bundle's standby stage
(scene-fixes-3 R1: it has to be the panel's own root, because
`07_scene_details.css` and `01_tokens.css` select the scene layout with
`.row:has(> :is(.scene-tabs, .image-tabs))`). So the overlay is a direct
child of the stage.

The overlay's item handler reads

    origItem.click(); closeOperationMenuOverlay();

and `closeOperationMenuOverlay` finds its node with
`document.querySelector`. `origItem.click()` is our own React item, which
sets the mode to `stash`; React flushes that inside the click, the layout
effect lifts the stage out of the document, and the overlay goes with it.
By the time `closeOperationMenuOverlay` runs there is nothing in the
document to find, so the theme's own teardown is a no-op and the overlay
comes back when the stage does.

That is the whole of it, and it is not a defect in `refract.js`: on Stash's
own panel the same three clicks leave nothing behind, because nothing moves
the node out from under the teardown.

### What was built

Two changes in `pages-scene/src/scene/SceneRoute.tsx`, both small.

1. **The stage sheds the theme's transient chrome before it leaves the
   document.** `sweepTransientChrome` removes everything matching
   `STAGE_TRANSIENT_CHROME` (today `.st-op-menu-overlay`, the one node
   `refract.js` appends as a direct child of this stage) from the stage in
   the layout effect that detaches it, and in that effect's cleanup. This is
   the ruling's first option, and it is what the theme's own panel does when
   the dialog opens.

   Nothing a plugin INJECTS is swept, and the line is not "whose node is
   it". Advanced Rating's heart inside `.scene-toolbar-group` is exactly
   what the standby stage exists to carry; the difference is that a menu the
   user closed two clicks ago is not part of the panel's state and a control
   the user can still see is.

2. **The merge intent presses the button a user would press.** The effect
   that finishes the hand-over used to click the native `.dropdown-item`
   behind the theme's overlay. On a themed Stash that item measures 0 x 0
   and the visible control is `.st-op-menu-item`, so clicking the native one
   bypassed the theme's teardown and left the scrim painted over STASH's
   panel for the length of the dialog: the same fault seen from the other
   side. The effect now prefers the overlay's items when an overlay is
   present and falls back to the native ones when it is not, which is the
   case on a Stash without the theme's JS. The item is still chosen by
   POSITION (last but one) with the English label checked only as a sanity
   test, which is unchanged.

### The proof

Real clicks throughout, `patchDropped: 1` on every run.

At 1600, after:

| | at rest | menu open | during the hand-over | **after Cancel** | +1.5s | **click Markers** | next kebab | the one after |
|---|---|---|---|---|---|---|---|---|
| `.st-op-menu-overlay` | 0 | 1 | **0** | **0** | **0** | 0 | 1 | 0 |
| painted `.st-op-menu-item` | 0 | 7 | **0** | **0** | **0** | 0 | 7 | 0 |
| `.dropdown-menu.show` | 0 | 1 | 0 | **0** | 0 | 0 | 1 | 0 |
| `aria-expanded` | false | true | false | **false** | false | false | true | false |
| nodes under `.scene-tabs` | 473 | 482 | 735 (Stash's) | **471** | **471** | 406 | 415 | 406 |
| active tab | Details | Details | Details | Details | Details | **Markers** | Markers | Markers |

`document.elementFromPoint` after Cancel, at each control's own centre:

| point | before | after |
|---|---|---|
| Details tab | `DIV.st-op-menu-overlay` | **`A.nav-link.active`** |
| Markers tab | `DIV.st-op-menu-overlay` | **`A.nav-link`** |
| kebab | `DIV.st-op-menu-overlay` | **`BUTTON.btn.btn-secondary.minimal.dropdown-toggle`** |
| title | `DIV.st-op-menu-overlay` | **`DIV.TruncatedText`** (inside `H1.refract-sp-title`) |

At 390, in a 1200-tall window, after: at rest 486 nodes; after Cancel
**`ov 0`, `items 0`, `ddShow 0`, `aria false`, 484 nodes**, all four hit
points the panel's own; **the click on Markers switches the tab** (active
tab Markers). The two trailing kebab clicks at 390 land on the overlay card
rather than on the kebab, because at that width the theme's centred card
covers the strip; that is the theme's own layout and it reads the same on
the base build, which is why the sequence stops being informative there
after the fourth click.

### Against Stash's own panel

The same six clicks with the switch **off**, at 1600, in the same window:

| | at rest | menu open | during | after Cancel | +1.5s | click Markers | next kebab | the one after |
|---|---|---|---|---|---|---|---|---|
| overlay | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| painted items | 0 | 7 | 0 | 0 | 0 | 0 | 7 | 0 |
| `.dropdown-menu.show` | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| `aria-expanded` | false | true | false | false | false | false | true | false |
| active tab | Details | Details | Details | Details | Details | Markers | Markers | Markers |

Every one of those eight columns now reads identically on the owned panel.
The owned column differs from the theme's only in the node counts, which are
the two panels' own.

Shot: `shots/n2-after-cancel-1600.png`, the restored panel clipped to its
own box after kebab, Merge and Cancel.

---

## N1. Leaving the Edit tab lands on the tab that was clicked

### The reproduction, with real clicks

103836 at 1600, dark. Seven real clicks: Edit, Markers, File Info, Edit,
Filters, Edit, History. The reading is the active tab and the node count of
the active pane, taken after each click and again two seconds later.

| | switch on, before | switch on, after | switch off |
|---|---|---|---|
| start | Details, 145 | Details, 145 | Details, 399 |
| click Edit | Edit, 430 | Edit, 430 | Edit, 430 |
| **click Markers** | **Details, 145** | **Markers, 10** | Markers, 10 |
| 2s later | Details, 145 | **Markers, 10** | Markers, 10 |
| click File Info | File Info, 62 | File Info, 62 | File Info, 62 |
| click Edit | Edit, 430 | Edit, 430 | Edit, 430 |
| **click Filters** | **File Info, 62** | **Filters, 99** | Filters, 101 |
| 2s later | File Info, 62 | **Filters, 99** | Filters, 101 |
| click Edit | Edit, 430 | Edit, 430 | Edit, 430 |
| **click History** | **File Info, 62** | **History, 30** | History, 30 |
| 2s later | File Info, 62 | **History, 30** | History, 30 |

The before column is byte for byte the review's own table, with a third pair
added. Every after row now names the tab that was clicked. The two-node
difference on Filters is the one scene-fixes-3 recorded and explained:
`.container.scene-video-filter` reads 101 descendants on a cold render and 99
once Stash's own panel has rendered its copy of it, which a hand-over does.
Markers and History are identical to Stash's own.

### The mechanism

`useReturnFromEdit` watches Stash's own surface appear and go, and then calls
`handBack`. By the time it fires, the click has already done its work on
Stash's panel: Stash switched to Markers and closed the form in the same
commit. What was missing is that `handBack` then restored the owned panel
with the `activeTabKey` it had last written, which was the tab from before
the hand-over. The click reached Stash's element and Stash kept its state,
which is P4 satisfied; the panel that replaced Stash's a moment later simply
did not read it.

It matters more than a stray tab because there is no Cancel in Stash's scene
edit form. Clicking another tab is the only way out of Edit, so this is the
exit path rather than an unusual one.

### What was built

`activeTabKey` moves from `SceneView` up into `SceneRoute`, because the
hand-back is the route's and it now has to write the tab. Nothing else about
the panel changes: it stayed mounted through a hand-over before this and
still does, so no state is reset by the move.

`handBack` reads which tab Stash ended on, from the active nav link's
`data-rb-event-key`. React-Bootstrap's `Nav.Link` writes its `eventKey`
there, and Stash's scene tabs use the same keys this bundle does
(`scene-details-panel`, `scene-markers-panel` and the rest), verified on the
running server: no text matching, nothing to translate. The edit key is
refused rather than adopted, since it is not a tab this panel can show.

It reads Stash's chrome rather than Stash's data, and that is the only door
there is: `activeTabKey` lives in `useState` inside Stash's component, so it
can be neither read nor set. This bundle already drives Stash's own
operations menu the same way to finish a Merge. It covers the keyboard for
free as well, because Stash binds a, k, i and h to its own tabs while it has
the page.

**Only the edit door.** The Merge door hands over to a panel Stash has just
mounted, which starts on its own default tab, so adopting it would throw the
user's tab away. Measured: from History, kebab then Merge then Cancel reads
History, 30 nodes at rest, Details with 399 on Stash's panel while the dialog
is up, and **History, 30** at 1.5s and at 3s after Cancel.

---

## N3. Escape closes the operations menu's state as well as its paint

### The reproduction, with a real key

103836 at 1600, dark. One real click on `#operation-menu` through
`PROBE_ACTIONS`, then one real `Escape` through `PROBE_KEYS`. Two runs per
switch state, identical both times.

| after a real Escape | switch on, before | switch on, after | switch off |
|---|---|---|---|
| `.st-op-menu-overlay` | 0 | 0 | 0 |
| painted `.st-op-menu-item` | 0 | 0 | 0 |
| `.dropdown-menu.show` | **1** | **0** | 0 |
| `#operation-menu` `aria-expanded` | **"true"** | **"false"** | "false" |
| the kebab activated again | opens the menu | opens the menu (`ov 1`, 7 items, `ddShow 1`, `aria true`) | opens the menu |

The menu is open before the key in every one of those runs (`ov 1`, 7
painted items, `ddShow 1`, `aria "true"`), so the key had something to
close.

The follow-up activation is `element.click()` on the toggle, not a real
pointer press, and it is labelled that way because `probe.js` fires
`PROBE_KEYS` after `PROBE_ACTIONS` and there is no step order that puts a
real click after a real key in one run. It runs the same handlers: the
theme's operations-menu overlay is built from a body-level click delegate
and this component's toggle is a React `onClick`, both of which a bubbling
click reaches. The same call on the switch-off column gives the same result,
so the two columns are compared like with like.

**A dispatched `keydown` is not a substitute for the key here**, and the run
that shows it is worth recording: with the switch OFF, a
`new KeyboardEvent("keydown", {key: "Escape"})` on `document` and on
`document.body` leaves `.dropdown-menu.show` at 1, where the real key closes
it. React-Bootstrap's Dropdown does not answer the synthetic one. So every
number in the table above is a real `Input.dispatchKeyEvent`.

### The mechanism

This bundle draws its own dropdown, so the key is its own to answer.
`refract.js` binds Escape to removing `.st-op-menu-overlay`, which is why
the paint went; nothing told the component, so `open` stayed true, the
native menu kept `.show` (a `0, 0, 0, 0` box, since the theme hides it) and
the toggle kept `aria-expanded="true"`. The visible cost is a click: the
next press on the toggle is spent on `setOpen(false)` rather than on opening
the menu. The invisible one is that assistive technology is told a menu is
expanded when nothing is on screen.

Round 3 filed this as pre-existing and identical with the flag off. On this
build it is not, and this lane reproduces the review's reading: with the flag
off, a real Escape closes the menu cleanly, twice out of twice, in the same
window and the same session.

### What was built

One effect in `OperationsMenu` (`pages-scene/src/scene/ControlStrip.tsx`): a
`keydown` listener on `document`, bound only while the menu is open, that
sets `open` to false on Escape. The key is not consumed, so anything else
that wants Escape still gets it, and there is no listener at all when the
menu is closed.
