# Owned scene panel: the fix lane

The ten findings in `docs/briefs/owned-scene/REVIEW.md` (lane
`review-scene`, commit `6c1170e`), fixed and measured. Worktree
`Projects\stash-refract-scenefix`, branch `scene-fixes`, off `entity-pages`
at `1faf456`.

Everything below is in `pages-scene/src` with `pages-scene/dist` rebuilt
and committed beside it. **`refract.js` was not touched**: finding 4 was
offered either as a two-line dispatch from the theme's toggle or as
reading the body class the theme already flips, and the class is both the
smaller change and the signal the patched panel has always used.

## Environment

| Fact | Value |
|---|---|
| Stash | v0.31.1 / 4de2351e, through the auth proxy on :9998 |
| Theme build measured against | deploy fingerprint `af8f76128f0d`, `4cfc936 entity-pages (v1.25.0 FINAL CANDIDATE)` |
| Probe port | 9251, `PROBE_LANE=scene-fixes`, private copies of `probe.js` and `stamped.sh` |
| Write guard | the shared `pre-guard.js` (which now covers the counters by name), plus a lane file widening it to `sceneMerge`, `metadataScan`, `metadataGenerate`, `sceneDestroy` and `scenesDestroy`, because this lane exercises Merge |
| Flag seeding | `refract.ownScenePage` pinned through `Storage.prototype`, so refract.js's boot pull cannot overwrite it; every run asserts `body.refract-owned-scene` |
| Scenes | 103836 (24 tags, 2 performers, a description), 32880 (138 tags, 3), 17783 (1 tag, 1 performer), 17189 (sparse), 63572 (4 markers) |

**Two dev plugins, per the plugin-order note in
`docs/briefs/owned-pages/BUILD_LOG.md`.** The theme's deployed manifest
already lists `pages-scene/dist/refract-scene.js`, and Stash serves each
plugin's files concatenated at one URL, so one dev plugin cannot replace
just this bundle. `refract-scenefix-dev` sorts after `refract` and so
loads FIRST (its `patch.instead("ScenePage")` takes the outermost frame);
`aa-scenefix-css-dev` sorts before it and so loads LAST (this lane's copy
of a duplicated rule wins the tie). The JS plugin's seed script also drops
any LATER registration of `ScenePage`, which the perffix pair did not
need: without it, a hand-over would land on the theme's older `SceneRoute`
rather than on Stash's own panel, and finding 9 could not have been
measured at all.

**One thing the pair cannot reproduce, and it caught a real result.** A
declaration this lane REMOVES still ships in the theme's deployed copy of
the sheet, because only ties are won on source order. The hover work hit
it: with the old `color: var(--accent-bright)` gone from the source but
still live in the deployed copy, light-mode hover measured a colour move
to the pale accent that the real single-copy build would not have. The
fix restates the resting ink explicitly, which is correct in both builds.
Any later lane using this pair should assume a removed declaration is
still live.

`C:\Users\ethork\.stash\plugins\refract\` was never written.

---

## F1. The expanded performer cards took their grid track

`fe697cd`

Stash sizes `.performer-card` to a flat 280px for its own grids, and the
owned panel had no rule of its own, so the cards were 120px wider than
either track the grid computed. The theme's patched panel does not have
the fault because its count-keyed rules hand the card `width: 100%` in a
two-up grid; the fix is those three declarations, unscoped from the count,
plus the gap moving from `--gap-md` to `--gap-lg` so the pair sits at the
10px the patched panel uses.

Measured, 103836, grid tracks and card boxes:

| Width | before | after |
|---|---|---|
| 1440 | tracks 160.5/160.5, cards 280 at x 39.5 and x 211, **116.5px overlap**, card two to x 491 against a panel edge of 405 | tracks 158.75/158.75, cards at x 41.3 and x 212.8, no overlap, right edge 371.6 |
| 968 | same 280px card | tracks 214.875 x4, cards fill them |
| 807 | same | tracks 174.625 x4 |
| 600 | same | tracks 185 x3 |
| 390 | same | tracks 177.75 x2 |

17783 (one performer) and 32880 (three) measured at 1440 and 390: every
card fills its track, no overlap, nothing past the panel edge, no document
overflow at any width. The patched panel for reference at 1440: tracks
157/157, gap 10, cards at x 38.3 and x 207.5.

## F2. The tag fold is re-taken whenever its inputs move

`8365a0d`, and a second gap closed in `95814f6`

**Diagnosed, not guessed.** The `ResizeObserver` constructor was wrapped
in a prescript to record every construction, every `observe` and every
delivery. `TagRow`'s observer was never constructed: its passive effect
ran exactly once, 2,461ms into a cold load, found the row, found
`ResizeObserver`, and returned because `scrollPortOf(row)` was null.
`.tab-content` is not yet a bounded scrolling box when React flushes the
first commit's passive effects, and an empty dependency list never looks
again. A probe's own observer on the same node fired twice on the stars
and once on a width change, which is what the review had already proven
from the outside.

Four changes, and the last two are the regression lane's rule for the
patched panel applied here:

1. The observer is attached from the MEASURE path, so a scrollport that
   appears late is picked up.
2. It observes every element the answer depends on, not just the
   scrollport, because "Read more" does not resize the scrollport at all,
   it grows a sibling above the row. The column's child LIST is watched
   too: turning "Scene metadata" off removes the record rather than
   shrinking it, and a size-only observer read that as nothing happening.
3. Re-asking is gated on a signature of the four inputs (port width, port
   height, the row's top inside the port, the reserve below it). None of
   them moves when the fold moves, so the loop cannot feed itself.
4. An unmeasurable pane places the documented fallback of eight, records
   NO signature and asks again on the next frame, up to forty tries. It is
   a placement, not an answer.

Measured, 103836 at 1600, chips / pane overflow / credit-row bottom
against a panel bottom of 979.8:

| | before | after |
|---|---|---|
| at rest | 21, 0px, 946.9 | 21, 0px, 946.9 |
| tier chip opens the stars | 21, **254px**, **1215.6** | 4, 0px, 952.5 |
| stars closed again | n/a | 21, 0px, 946.9 |
| "Read more" | 21, **93px**, 1026.6 | 15, 0px, 933.3 |
| "Read less" | n/a | 21, 0px, 946.9 |
| panel forced to 300px | 21, **162px** | 14, 0px, 933.3 |
| back at 385px | n/a | 21, 0px, 946.9 |

Every stimulus refolds and every one corrects back, which is the half the
patched panel's old settle loop could not do. Determinism held: three cold
loads at 1600 give 471 nodes, 21 chips, "3 more" and zero overflow, every
time.

## F3. Every control takes the 44px touch floor below 820

`6acb19b`

47 focusable controls at 390 on 103836, 45 of them under 43.5px before
this. The technique per control is decided by whether it paints a box at
rest, because the floor has to be reached without redrawing the panel.

| Control | box before | box after | hit band after |
|---|---|---|---|
| studio eyebrow | 14.7 | 44.7 | 45.25 |
| tier chip | 24 | 24 | 44.5 |
| favourite (Advanced Rating) | 22 | 22 | 44.5 |
| the two counters, four buttons | 26 | 26 | 44.5 |
| organised | 22 | 22 | 44.5 |
| operations kebab | 22 | 22 | 44.5 |
| multiview button | 22 | 22 | 44.5 |
| tab links, six | 28.8 | 44 | 44.5 |
| tag links, 24 | 20.7 | 20.7 | 43.75 to 44.5 |
| director | 13 | 44 | 44.5 |
| faces, two | 40 | 40 | 44.5 |
| performer names, two | 15 | 44 | 44.5 |
| the three disclosures | 44 | 44 | 44.25 |

The hit band is the honest measurement and it is what the table reports:
the document is asked what is at each quarter pixel up and down the
control's centre line, and the band is how far the answer is still that
control. A pseudo-element overlay is invisible to `getBoundingClientRect`
and a padded box can be clipped or shadowed by a neighbour, so the box
alone would have passed things a thumb fails.

47 of 47 pass at 390 and at 600, in dark and in light; 162 of 162 on
32880 at 390, 19 of 19 on 17783. Visible boxes unchanged at every width:
control strip 38px at the same y, tier chip 24, count pill 26, tag chip
34.7, face 40. No document overflow.

**Three things had to be measured rather than reasoned about.**

- The overlay started on `::before` and had to move to `::after` for the
  strip, because `::before` on those six buttons IS the icon: 07:2516
  draws the eye, drop, heart, box, kebab and grid as a masked
  pseudo-element 14px square. The first attempt measured a 14px target
  and would have shipped six missing glyphs.
- On the tag chip the overlay had to move from the badge wrapper onto the
  anchor. An absolutely positioned pseudo-element paints above its host's
  own in-flow children, so the wrapper's overlay covered the link and all
  24 tag targets went from 20.7px to unreachable; the point reported the
  wrapper.
- The chip ROW needed 9.3px of row gap instead of 4.2. At a 38.9px pitch
  the row below reached into this one and every chip capped at 38.5
  however tall its own overlay was. That is the spacing the target-size
  rule allows in place of size, and the chips keep their own dimensions.

**Two `!important` declarations** went into `cascade.css` with their
reasons: the counter group is `overflow: hidden !important` (07:771) so it
can clip its buttons' fills, and overflow clipping clips hit testing too;
and two of the strip buttons have their `::after` cancelled outright
(07:2910).

**One exception, recorded rather than hidden.** `.nav-tabs` is
`overflow-y: hidden` so its horizontal scroller has no vertical bar, so a
44px tab inside a 36.8px strip would measure 44 and be clipped to 36.8.
Below 820 the strip itself takes the floor and grows from 36.8px to 50px.
That is 6.11 applied one level down: at phone size this theme imitates the
platform's own chrome, and a 36.8px tab row is not that. Above 820 nothing
changes: measured at 968 the strip is still 36.8.

## F4. "Scene metadata" applies without a navigation

`95814f6`

`MetaStrip` listened for a `refract:settings` document event that
refract.js does not dispatch (grepping the shipped build for the string
returns nothing). What refract.js does do, in the same function that
writes the key, is flip `body.refract-hide-scene-meta`, which is what the
patched panel has always followed. The strip reads the class now and
watches it with one shared `MutationObserver` on the body; the event
listener is kept as well for a refract.js that grows the contract.

Measured on 103836 at 1600, driving exactly what refract.js:5460 does:

| | record box | tag chips | pane overflow |
|---|---|---|---|
| before | 38.5, 797.4, 328, 32.2 | 21 + "3 more" | 0 |
| 60ms after hiding | absent | 24, no disclosure | 0 |
| 60ms after showing | 38.5, 797.4, 328, 32.2 | 21 + "3 more" | 0 |

No navigation at any point. The fold re-budgets with it, which is the
second gap this found: a sibling leaving the column changes the reserve
without resizing anything, so before the child-list observer went in the
row stayed at 24 chips after the record came back.

## F5. The credit row is pinned only when there is something to pin against

`c70ffb8`

The slack between the natural bottom of the content above the credit slot
and the foot of the pane is measured, and the pin is dropped when it is
not earning its keep. The measurement is pin-independent by construction:
it reads the bottom of the element BEFORE the slot, which the pin does not
move, plus the slot's own height, which the pin does not change. So the
answer cannot depend on itself and the class cannot oscillate.

| Scene | slack | pin | credit slot before | after |
|---|---|---|---|---|
| 103836 | 14.6px | holds | 38.5, 843.7 | unchanged |
| 32880 | 32.1px | holds | 38.5, 830 | unchanged |
| 17783 | 459.4px | dropped | y 830, **445px band** under a record ending at 384.8 | y 398.8, 29.1px under the record |
| 17189 | 573.7px | dropped | empty slot at the foot, **616px void** | slot directly under the record |

The distribution is bimodal because the fold either fills the pane or
cannot, so the 48px threshold sits in a wide empty band rather than on a
delicate edge.

The sparse tab gets an invitation per 6.22 rule 3: one line saying what
would fill it and the action that does it, named for the tab it opens so
the word read is the word landed on. Measured on 17189: the line and the
action sit at the top of the pane where the description would be, and the
action hands the page to Stash's edit panel with 27 inputs and the Edit
tab active.

> This scene has no description, tags or performers yet.  **Edit**

The first draft of the slack measurement had the same fault this lane
fixed in the tag fold: it observed the column, which is flex-sized in a
fixed-height pane and so never resizes, and 103836 kept the loose class it
was given while the fold was still at eight chips.

## F6. The three disclosures answer a pointer

`6e56390`

Hovered and unhovered measured identical on every property because the
rule was `color: var(--accent-bright)` over a resting
`color: var(--accent-ink)`, and in dark `--accent-ink` IS
`--accent-bright` (01_tokens:254). The one property it changed could not
change. In light it would have moved the wrong way, from the darkened ink
to the pale shade 3.1 rule 5 reserves for fills.

The hover now speaks the panel's own language: the accent-tint fill and
accent-glow rim the tag chip takes, the rim as an inset shadow so nothing
moves, and in dark the ink lifting to the high-key text shade. In light
the ink holds still because it is already the darkest readable shade of
the accent, so the fill and the rim carry the state; that is a partner
rule in dark's scope rather than a value compromised across both modes.
The plate is reserved at rest with padding its margin cancels, so the ink
is where it always was and the plate bleeds 6px into the panel's own
inset.

Measured with a real pointer (`Input.dispatchMouseEvent`), 103836 at 1600,
the tag disclosure:

| | colour | background | shadow | box |
|---|---|---|---|---|
| dark, resting | rgb(192,132,252) | transparent | none | 32.5, 764.6, 48.6, 20.8 |
| dark, hovered | rgb(233,213,255) | rgba(168,85,247,0.12) | inset 1px rgba(168,85,247,0.28) | identical |
| light, resting | color(srgb 0.317 0.11 0.505) | transparent | none | |
| light, hovered | same ink | rgba(147,51,234,0.08) | inset 1px rgba(147,51,234,0.18) | identical |

All three disclosures were hovered in turn and only the hovered one
responds.

## F7 and F10. One disclosure pair, a singular tag label, Stash's strings

`f577865`

Three vocabularies for one gesture became **More** and **Less**, the pair
the owned performer and group pages already use, stated once in `types.ts`
so a fourth disclosure cannot invent a fourth wording. The tag count keeps
its figure: "3 more" and "Less". The tag section header singularises;
measured on 17783 it reads "Tag 1" where it read "Tags 1", and Stash's own
header reads "Tag" there.

The owned menu and Stash's own menu on the same server now render the same
seven strings character for character, measured on 103836 with the flag on
and off:

    Rescan · Generate… · Generate thumbnail from current ·
    Generate default thumbnail · Submit to Stash-Box · Merge... · Delete

"Generate…" is U+2026, which is what `Scene.tsx` writes as a literal after
the message; "Merge..." is three periods, which is what it writes for that
one, so the two are deliberately different and both match.

## F8. The title keeps the hook the marker injector reads

`95814f6`

`injectMarkerSeeAllButton` (refract.js:7484) reads
`.scene-header-container h3.scene-header` for the filter-chip label and
the owned panel renders `h1.refract-sp-title`, so the link arrived
labelled "Scene 63572". The panel renders the hook element, visually
hidden and `aria-hidden` because the visible h1 above it is the heading
and a second one would be a duplicate to a screen reader.

Measured on 63572: the href now carries
`"label":"SweetBettyParlour.20.04.12 - This is Spooky Scat Wife
Betty.mp4"`. The hook measures 1x1 out of flow, and every landmark on
103836 at 1600 is unchanged to the tenth against the owned-scene build
log's own table (studio 38.5/108.3/37.9/14.7, title y 137, specs y 169.6,
strip y 198.3, tier chip y 205.3, tab strip y 250.3, pane 38.5/295.4).

Section 6 of `SCENE_ROUTE_MAP.md` should gain this class, since the map
lists the class names the panel keeps as a contract.

## F9. Merge opens a dialog on the first click

`b46b664`

Checked live on the running server: 69 registered components with no name
matching `/erge/`, 35 loadables and none of them a merge dialog. So the
dialog is genuinely unreachable from a plugin on v0.31.1 and the item
handed the page back and stopped there.

The hand-over carries an intent now. When Merge is what it was for, an
effect on the other side opens Stash's own operations menu and clicks its
own Merge item once Stash's panel has mounted. Both are real clicks on
Stash's own controls, so Stash's handlers stay in charge. The item is
found by position, the last but one, which is fixed at both tags and is
the one handle that survives a translated install; the English label is
checked as a sanity test and a mismatch is logged rather than acted on.

Measured on 103836 at 1600, ONE click on the owned menu's "Merge...":

| | dialog | title | panel | ms |
|---|---|---|---|---|
| v0.31.1 (registry has no modal) | open | "Merge", 2 inputs, Cancel and Next | Stash's | 100 |
| registry HAS the modal (stub seeded in a prescript) | open in place | the stub, carrying scene 103836 | stays owned, `refract-owned-scene` kept | 100 |

Nothing was written on either run.

---

## The panel introduces no console error

`3d58f0a`

Three of the panel's ResizeObservers changed layout inside the observation
cycle, and each raised Chrome's "ResizeObserver loop completed with
undelivered notifications" as an uncaught error: the tag fold's
re-measure, the credit slot's slack measure and the description's clamp
read all move each other's inputs. Measured on 103836 at 1600, three cold
loads each, the count went 4 uncaught, then 3, then 2 as each callback was
deferred to the next animation frame.

| | console errors | uncaught |
|---|---|---|
| patched panel | 1 | 2 |
| owned panel | 1 | 2 |

Both are the pre-existing ones the review recorded: the probe guard's own
`configurePlugin` reply, and `stashUserscriptLibrary`'s
`findScene.performers is not iterable` twice.

Across three round trips to /scenes and back, both panels report exactly
the same tally: 1 console error and 14 uncaught (8 performers-not-iterable,
3 `Cannot read properties of null`, 3 `Script error.`).

## No leaks

Three round trips to /scenes and back on 103836: one panel, one marquee,
three disclosures, one hook, 21 chips and 469 nodes under `.scene-tabs`
every round. The document grows 2 nodes per round, which the review
recorded as Stash's own.

## Widths and modes, after everything

103836, dark, no horizontal overflow at any width, one console error and
the pre-existing uncaught at every one:

| Width | panel | strip | tab strip |
|---|---|---|---|
| 1600 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.8 |
| 1440 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.8 |
| 968 | 20, 767.3, 928, 666.8 | 28.5, 875.8, 911, 38 | 28.5, 927.8, 620, 36.8 |
| 807 | 20, 676.7, 767, 872 | 28.5, 785.2, 750, 38 | 28.5, 837.2, 620, **52** |
| 600 | 0, 527.8, 600, 882.5 | 2, 631.8, 596, 38 | 2, 683.8, 596, **52** |
| 390 | 0, 229.9, 390, 1119.6 | 2, 333.9, 386, 38 | 2, 385.9, 386, **52** |

Light mode at 1600 and at 390 measured with the same results, 47 of 47
controls at the floor and no overflow.

## Afterwards

- `{ configuration { ui } }` holds no `refract.own*`, no `refract.webgl*`
  and no `refract.hideSceneMeta`: 52 refract keys, all of them the user's
  own settings.
- Scene 103836 reads `o_counter 0, play_count 0, play_history [],
  o_history []`, which is what the review restored it to.
- Scene 17783 reads `o_counter 3, play_count 2, rating100 100`, unchanged.

## What is left

1. **`SCENE_ROUTE_MAP.md` section 6 should list `h3.scene-header`.** It is
   another lane's file, so it is reported rather than changed here.
2. **The tag run's links take a 44px line pitch below 820**, along with
   the performer names and the director. On a scene with a hundred tags,
   expanding the run is therefore a long list rather than a paragraph.
   That is the honest reading of a touch floor on inline links, and it is
   listed so it is a decision rather than a surprise.
3. **The three pre-existing items the review listed stay pre-existing**:
   the two light-mode contrast rows that belong to `07` and `09`, the
   operations menu not closing cleanly on Escape, and the empty markers
   wall on 63572. None was touched.
4. **The dev-plugin pair cannot show a REMOVED declaration going away.**
   See the environment note above; it is worth folding into the shared
   plugin-order note.
