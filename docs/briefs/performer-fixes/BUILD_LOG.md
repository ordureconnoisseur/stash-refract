# Owned performer page: the fixes

The lane that answers `docs/briefs/owned-pages/REVIEW.md`. Worktree
`Projects\stash-refract-perffix`, branch `performer-fixes`, off
`entity-pages` at 1faf456.

Two findings in that review are somebody else's: F2 (`r`, `e` and `f`) is
the keybinds lane, and F8 (Details clamped with no way out) was already
merged on `entity-pages` at ecbb955 before this lane opened. Everything
else in the review is closed here, plus F11 and the type half of F12.

---

## The rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 on :9999, read through the auth proxy on :9998 |
| Probe port | 9250, own copies of `probe.js` and `stamped.sh` |
| `PROBE_LANE` | `performer-fixes` |
| Write guard | on every run, fetch and XHR, mutations counted and refused |
| Seeds | `refract.ownPerformerPage` LOCKED on `Storage.prototype`, asserted through `body.refract-owned-performer` in every result |
| Dev plugins | `refract-perffix-dev` (JS) and `aa-perffix-css-dev` (CSS) |
| Theme deploy dir | never written |

**Two dev plugins, and why the ids look like that.** Stash serves plugin
scripts in DESCENDING id order, which is measurable rather than
documented: `undo_autotag`, `stash-tv`, `refract-studio-dev`, `refract`,
`performerSource`, ... So `refract-perffix-dev` loads BEFORE `refract`,
and `aa-perffix-css-dev` loads after it. That is the arrangement the lane
needs, in both directions at once:

- Stash chains `instead` functions with `fns[0]` outermost
  (`patch.tsx:runInstead`), so the lane's bundle has to register FIRST to
  win the page. Loading before the theme is what does that.
- CSS ties are settled by source order, and the theme's deploy directory
  already ships a copy of this bundle's stylesheet, so the lane's copy
  has to load LAST or every rule it changes loses silently to the old
  one. Loading after the theme is what does that.

**And a third prescript, `pre-solo.js`, which the review did not need and
this lane did.** With both copies of the bundle loaded, the lane's build
wins the page but the thing it DELEGATES to is the theme's older copy of
itself rather than Stash's component. Measured: clicking More actions
flipped the mode correctly, rendered the return control, and still showed
an owned page, because `next` was the old bundle's own owned page. The
first hand-over reading of the session was therefore "nothing happened",
which was the rig and not the build. `pre-solo.js` wraps
`PluginApi.patch.instead` and drops every `PerformerPage` registration
after the first, so `next` is Stash's `PerformerPage` exactly as it is in
a released build. Every hand-over number below was taken with it, and it
reports how many registrations it dropped (`dropped: 1`) so the run says
which world it measured.

Nothing was written. After the whole matrix, `{ configuration { ui } }`
holds 53 `refract` keys and none of them is `ownPerformerPage`, an
`own*` key or a `webgl*` key.

---

## F1. "RANKING 493 of 492" on every unranked performer

**Commit `deaa11d`.**

`useRank.readBadge` started at Ascension's badge `title`. For a performer
Ascension has never matched, that title reads
`Battle Rank #493 of 492 performers (Ascended Score: 0.00) (Rating: 1/100)`
while `.hon-rank-text` inside the same badge reads `Unranked`.

The badge's own rank element is read first now, and believed: a whole
number is a rank and anything else is the plugin saying it has none. The
title is consulted only after that, a position past the end of the field
is rejected, and where both are present they must agree, so either tell
would have caught this on its own. The retry that waits for Ascension
also stops on the badge ARRIVING rather than on the badge carrying a
rank, because a badge that says Unranked is an answer.

| Performer | `.hon-rank-text` | Before | After |
|---|---|---|---|
| 775 Alehia | `Unranked` | `RANKING 493 of 492` | no Ranking cell |
| 513 Knkykttn97 | `Unranked` | `RANKING 493 of 492` | no Ranking cell |
| 1358 | `Unranked` | `RANKING 493 of 492` | no Ranking cell |
| 265 Ai Uehara | `98` | `RANKING 98 of 492` | `RANKING 98 of 492` |

The standing row on 775 is now `SCENES 0` alone, and on 1358
`SCENES 6` and `ACTIVE 2011 to now`.

---

## F3. The ragged read-out grid

**Commit `b5f2c48`.**

Two faults, one visible and one structural.

`cols = min(6, max(2, ceil(n / 2)))` counted every tile, including the
two that take a whole row. August Ames's twelve ordinary read-outs are a
run of ten and a run of two, split by Tattoos and Piercings, so six
columns asked a run of ten to fill rows of six. And `max(2, ...)` put a
single read-out beside an empty cell. Separately,
`if (!tiles.length && !extension) return null` never fired, because
`ExtensionSlot` was passed as an element and an element is truthy whether
or not it renders anything.

The fix is not a cleverer column count. **The cells are flex items now,
not grid cells.** A grid track exists whether or not anything occupies
it; a flex line's items grow into the room a short row leaves. So the
column count became an ideal width (`--tile-basis`, one value per count)
rather than a table, it is taken from the longest RUN of ordinary tiles,
and the narrow steps take `max()` of their own floor and that basis so a
one-read-out performer is not told to draw three cells. The caller passes
`null` for the extension when `hasCustomFields` says there is nothing in
it, and `.refract-pr-grid:empty` is the floor under that.

Rows measured as geometry: cells summed plus their 1px gaps against the
plate's inner width, so a short row shows up as a positive `short`.

| | Before | After |
|---|---|---|
| 257 cols | 6 | 5 |
| 257 rows | 6, **4 (short 376.7)**, 1, 1, **2 (short 753.3)**, 1 | 5, 5, 1, 1, 2, 1, all short 0 |
| 513 | 1 cell, **short 565** | 1 cell, short 0 (one full-width row) |
| 775 plate | 1131 x 2px | not rendered |
| 265 | 5, 5, 1, all short 0 | unchanged |

At 1440 / 968 / 807 / 600 / 390 on 257 and 513, every row on every step
reports `short 0` and no step overflows horizontally. The plate is
5-wide at 1440, 3-wide at 968, 2-wide at 807 and below on 257, and stays
1-wide at every step on 513.

Shots: `shots/before-257-1600-dark.png` against
`shots/after-257-1600-dark.png`, and the same pair for 513 and 775.

---

## F4. performerSource's controls, floating

**Commit `17be9bc`** (the host and its markup),
**`b5f2c48`** (the `display: contents` rule and the row's wrap).

The plugin's first anchor is `#performer-page .details-edit`, which is
Stash's own class for a detail page's action row. The owned page renders
no `.detail-header` and no `.details-edit`, so the plugin took its last
resort and pinned itself to the window.

The action row ends in a host carrying that class. The host is
`display: contents`, which is what makes it a slot rather than a second
row: the theme's `.details-edit` recipe is written for a row (a flex box,
a rule above it, 0.85rem of its own padding, all `!important`) and an
element with no box answers all of it at once. An injected control
becomes a child of the action row and takes the row's gap, its button
shape and its ground; empty, the host is nothing at all. It sits before
Delete, so the destructive control stays the row's last word. The row
also wraps now, because its width is not this page's to know.

| | Before | After |
|---|---|---|
| `#psrc-find-btn` class | `psrc-wrap psrc-float` | `psrc-wrap` |
| position / z-index | `fixed` / 1200 | `static` / auto |
| box at 1600 on 257 | 18, 935.3, 359.9, 46.7 | 1184.3, 111, 308.1, 28 |
| parent | `body` | `.refract-pr-action-ext.details-edit` |
| action row | 1273, 99.1, **283.5** | 957.7, 99.1, **598.8** |

Inline at 1440, 968, 807, 600 and 390 as well, and at 807 and below its
buttons take the 44px floor with the rest of the row. One extra rule
keeps an injected control inside the row it landed in
(`max-width: 100%`, and `flex-wrap: wrap`, which is inert on anything
that is not a flex container): at 390 the plugin's pair measured 308 in a
301px row.

**This is now a documented extension point**, and it belongs in the route
map's section 5 as item 9: *the action row takes injected children, and
`.details-edit` on `#performer-page` is the anchor*. The overseer should
fold that into `PERFORMER_ROUTE_MAP.md`, which this lane does not own.

---

## F5. Advanced Rating criterion tags

**Commit `b5f2c48`.**

Eight of August Ames's seventeen tags are `Ass ★: 5` and its siblings.
Rendered as chips they are strings; rendered as meters they are data
(P3), and the theme's own band has drawn them as meters on this surface
since 1.22.

Ported from `refract.js` `refractPhCats`: the same split rule
(`/^(.+?)\s*★\s*:\s*(\d+(?:\.\d+)?)\s*$/`), the same top-of-scale rule
(five, or the largest score present), and the same class names, so
`08_misc_mid.css` styles the meter, its track, its fill, the `is-full`
accent and the light-mode partner rules unchanged, and there is one
implementation rather than two. Read from `performer.tags` rather than
from the DOM. The track carries `aria-hidden`, because it repeats the
figure printed beside it.

| 257 | Before | After |
|---|---|---|
| Chips in the tag run | 17 | 9 |
| Meters | 0 | 8 |
| Meter values | | `Ass 5 of 5` fill 100% ... `Technique 4 of 5` fill 80% |
| Meter row | | 425.5, 755.3, 1131, 38.4 |

The remaining nine tags stay chips rather than going behind the patched
band's "9 tags" count. That is the owned page's phase-2 decision
(deliberate difference 2) and it is unchanged: a count is what a band
with thirty-one chips needs, and this one budgets its rows instead.

---

## F6. Escape and the delete confirmation

**Commit `17be9bc`.**

Stash's `AlertModal` renders `<Modal show={show}>` with no `onHide`, so
react-bootstrap's own keyboard handling has nothing to call. Escape is
bound on `document` in capture for exactly as long as the dialog is up,
and unbound with it.

Driven with real `Input.dispatchKeyEvent` and real
`Input.dispatchMouseEvent`, on 265:

| | Before | After |
|---|---|---|
| Click Delete | dialog open, "Delete Ai Uehara?" | same |
| Then Escape | **still open**, 1 modal | closed, 0 modals |
| Page after | intact | intact, zero errors |

---

## F7. The sparse performer's band

**Commit `b5f2c48`.**

Two separate things were wrong on Alehia, whose every field is empty.

Stash answers `image_path` for every performer, and for the 234 here
with no photograph it answers its own silhouette with `default=true` on
the query string. Blurred to 52px that is one grey smear, the same on all
234, which is 6.22 rule 1 exactly. `portraitPath` returns null for it, so
`.refract-pr-fill:not([data-shot])` fires and the band draws its designed
ground.

And the band was 575px tall because the 340px card is 509 and the head
filled 146 of it, so about 400px of the band was blurred placeholder. A
performer with no picture, no read-outs, no aliases, no details, no tags
and no custom fields gets the 240px card the 1200 step already uses, no
46px hang (that is a composition for a band taller than its content), and
a line saying what would fill it beside the two actions that would fill
it (6.22 rule 3, 6.21 voice): *"No details recorded yet. Edit adds them,
and Auto tag looks for scenes that match this name."*

| 775 | Before | After |
|---|---|---|
| Band height | 574.6 | **396.1** |
| Card | 340 x 509 at y 122.8 | 240 x 359 at y 94.3 |
| Head | 1131 x 145.9 | 1231 x 185.9 |
| `data-shot` | `1` (the silhouette) | absent |
| Read-out plate | 1131 x 2 | not rendered |
| Empty state | none | the line above |
| Nodes under the page | 265 | 269 |

The patched 1.24 band for the same performer is 442. Same in light mode
(`shots/after-775-1600-light.png`), and at 600 and below the card is
already at its smallest so the only saving left is the hang, which that
step takes anyway.

---

## F9. More actions was one-way

**Commit `b5f2c48`.**

Two ways back, because they answer different moments.

`stash` mode ends on the next navigation: a tab click, or a different
performer. That is the user leaving the view they were handed. `edit`
mode deliberately does NOT end on a tab change, because Stash's form
holds unsaved input and snapping back would discard it; edit stays the
documented one-way cost.

And while the hand-over is up the page renders one control above Stash's
own, "Back to Refract's page", a text control rather than a peer of
Stash's action row because it reveals a view and does not act (6.5).

Measured on 265 with `pre-solo.js`, so `next` is Stash's component:

| Step | Before | After |
|---|---|---|
| Click More actions | Stash's header, 5 actions + the plugin's 2 | same, plus a return control at 39, 94, 140, 22 |
| Then click the Galleries tab | route `/galleries`, **still Stash's page** | route `/galleries`, owned page back |
| Then click the return control | not available | owned page back, same route |
| Click Edit instead | Stash's form, 30 inputs, `.refract-pe-hide-male` | unchanged, and no return control |

---

## F10. The alias disclosure

**Commit `17be9bc`** (the copy, the size step and `aria-expanded`),
**`b5f2c48`** (the 44px floor list).

| 265 at 390 | Before | After |
|---|---|---|
| Box | 33 x 22 | **69 x 44** |
| `aria-expanded` | absent | `false`, then `true` |
| Labels | `all 6` / `fewer` | `Show all 6` / `Show fewer` |
| Type | 11.2 / 600 | 12.25 / 600 |
| Alias row on click | 25 to 83 | 25 to 83 |

The 44px floor list in `responsive.css` gained both disclosures; the
Details control was under it too (measured 44 x 44 at 807 and below now).
The control moved to the control step of the type ladder rather than the
chip step it sits beside, which is F12's fold and this one at once.

---

## F11. Contrast that does not move with the portrait

**Commit `b5f2c48`.**

The veil reproduced the patched band's stops, which put 0.62 of black
over the portrait at the TOP of the band, where the name, the actions,
the aliases and the standing figures all sit. 0.62 leaves 38% of a
photograph deciding the ground under the text, and that is what the
review measured: the standing label at 3.97:1 on a bright warm portrait
against 5.95 on a dark one, with the floor guaranteed by the picture
rather than by the design (3.1 rule 4: artwork gets a scrim).

0.84 is arithmetic. `--text-muted` is white at 0.55, so the ink is 0.55
of white over whatever ground the scrim leaves; with the blur at its
brightest possible value the ground is `(1 - a) x 255 + a x 10`, and
4.5:1 needs that at 62 or below, which needs `a` at 0.79. 0.84 lands the
worst case at 49 and about 5.1:1. The 46% stop went 0.82 to 0.90 with
it. Light mode keeps its own stops: worst case there is a BLACK portrait
under a white film, `--text-muted` is black at 0.65, and 0.72 already
computes to 5.18.

Measured from rendered pixels at 1600 (modal ground inside each element's
box, the element's own `color` composited onto it):

| Element | 257 dark before | 257 dark after | 265 dark before | 265 dark after |
|---|---|---|---|---|
| Name | 7.63 | 12.87 | 15.13 | 16.12 |
| **Standing label** | **3.69** | **5.08** | 5.63 | 6.07 |
| Standing value | 7.32 | 11.09 | 14.04 | 15.08 |
| Standing tail | 4.63 | 5.76 | 6.14 | 6.24 |
| Alias chip | 6.06 | 10.02 | 12.53 | 13.78 |
| Edit | 4.52 | 6.02 | 5.96 | 6.34 |
| Delete | 6.24 | 8.12 | 7.99 | 8.73 |
| Tile label | 6.06 | 6.16 | 6.16 | 6.16 |
| Tile value | 14.98 | 15.56 | 15.47 | 15.58 |
| Stash ID pill | 6.28 | 6.34 | 6.21 | 6.29 |
| Tag chip | 13.88 | offscreen | 13.40 | 13.74 |
| Details | 15.92 | 16.36 | | |
| Details control | 7.16 | 7.34 | | |
| Meter label | | 6.20 | | |
| Meter value | | 7.25 | | |

The spread on the standing label between a bright performer and a dark
one was 1.94 and is 0.99, and the low end went from below the reading
floor to above it. Light mode after, every element at or above 4.5:1:
257 worst 6.28, 265 worst 5.97 (both the standing label).

---

## F12, the type half. Ten pairs to six

**Commit `b5f2c48`.**

Counted the same way both times: every element in the band with its own
text node, excluding the card, the Ascension extension slot and the
rating group, on 257 at 1600.

| Pair | Before | After |
|---|---|---|
| 28 / 600 | the name | the name |
| 21 / 600 | standing values | standing values |
| 14 / 400 | Details | Details, **standing tails, read-out values**, the empty state |
| 12.88 / 400 | standing tails, read-out values | gone: `--fs-body` is the type table's own rung for "body copy, detail values", and `--fs-md` is for card titles |
| 12.25 / 600 | Edit alone | **every control**: all four buttons, Show all N, More |
| 12.25 / 400 | Auto tag, More actions, Delete | gone: folded up, since primary and secondary already differ in colour and in ground (3.5 rule 3) |
| 11.2 / 600 | the Details control | gone from the page's own type |
| 11.2 / 500 | alias chips | alias chips, **the Stash ID pill** |
| 10.08 / 600 | the Stash ID pill | gone: that was the eyebrow's pair doing a chip's job (6.7 wants `--fs-sm` at 500) |
| 10.08 / 600 uppercase | standing and tile labels | standing and tile labels, and the meter labels |
| **Total** | **10** | **6** |

Two footnotes on the count, both honest rather than convenient.

1. The criterion meters bring `--fs-sm` at 600 for their figure, which
   is a seventh pair on a performer who has them. It is the THEME's
   recipe, styled by `08_misc_mid.css`, shared with the patched band;
   restating it here for one page would fork a shared component's type
   to win a count. 11.2 then does two jobs, a chip and a figure, which is
   inside 3.5 rule 2's own diagnostic.
2. `--fs-lg` at 400 is the disambiguation, which neither 257 nor 265 has.
   It is an eighth pair on a performer who does.

Third-party ink is excluded from both columns: performerSource draws its
dimension caption at 9.55 / 600, which is the plugin's and not ours.

---

## What else was checked

- **Stability.** Two cold loads of 257 identical to the pixel: band
  1546 x 1001.9, plate 1131 x 468.7, 14 tiles, 4,027 nodes, zero errors.
- **Widths.** 1440, 968, 807, 600, 390 on 257 and 513, dark: no
  horizontal overflow at any step, no short plate row at any step, the
  injected controls inline at every step.
- **Light.** 257 and 265 at 1600, every element at or above 4.5:1.
  775 sparse in light: same 396.1px band.
- **Edit hand-over.** Unchanged: `.detail-header.edit`, 30 inputs,
  `.refract-pe-hide-male`, and no return control (edit is not the
  hand-over).
- **Flag off.** Stash's page, no owned markup, zero errors.
- **Node counts.** 257 3,994 to 4,027 (the eight meters), 265 621 to 629,
  513 3,241 to 3,245, 775 265 to 269 (the empty-state line).
- **Band heights.** 257 975.4 to 1001.9 and 265 597.4 to 600.8: the
  meters row and the read-out values moving from 12.88 to 14. 775 574.6
  to 396.1. 513 unchanged at 574.6, which is its card.
- **Reduced transparency and reduced motion** were not re-measured: the
  blur, its `opacity: 0.35` fallback and the motion rules are untouched,
  and a stronger scrim over the same wash can only raise contrast.

## What this lane did not do

- **F2** (`r`, `e`, `f`) belongs to the keybinds lane.
- **F12's other four**: the Stash ID pill's missing hover, lite mode
  being undefined rather than degraded on this surface, `52 kg` without
  the imperial half (deliberate, documented in `format.ts`), and the 0x0
  focus stop inside Stash's `GridCard`, which is the grid's.
- **The active tab at 3.45:1 in light mode** is the theme's shared tab
  recipe and belongs to the light-contrast lane, as the review says.
- **The route map** was not edited: the action row's extension point
  wants writing into `PERFORMER_ROUTE_MAP.md` section 5, which this lane
  does not own.

## What the lane template got wrong for this lane

Two things, both about the rig rather than the page.

1. **One dev plugin is not enough once the theme ships your bundle.**
   The template's dev-plugin recipe assumes the lane's bundle is the only
   copy. Since 1.25.0 the theme's manifest lists `pages/dist`, so a lane
   fixing that bundle has two copies loaded and needs its JS to load
   BEFORE the theme (to win `instead`, which is first-registered-wins)
   and its CSS to load AFTER it (to win ties, which are last-wins). Those
   are opposite requirements and they need two plugin ids, chosen against
   Stash's descending-id load order.
2. **Even then, a hand-over measures the wrong thing.** Delegating with
   two copies loaded delegates to the older copy of yourself, and the
   result looks exactly like a hand-over that did not happen. Drop the
   later registrations from a prescript, and have the run report how many
   it dropped.
