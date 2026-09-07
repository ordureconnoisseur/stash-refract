# front-fixes-2 build log

The round-2 home-page review's four build findings that live in this
bundle, worked through against the deployed 1.25.0 candidate. N2, N3 and N4
are in the shared `grid/src` plate and belong to grid-fixes-3 this round, so
nothing here touches `grid/`.

Branch `front-fixes-2`, worktree
`C:\Users\ethork\Projects\stash-refract-frontfix2`, based on `entity-pages`
at ed8d39f. Review: `docs/briefs/review2-front/REVIEW.md`. Round 1's fix
lane, whose rig this reuses: `docs/briefs/front-fixes/BUILD_LOG.md`.

| finding | commit | what it was |
|---|---|---|
| N1 studio and performer links land on a blank page | `707e28e` | the anchor's absolute href was pushed into the router |
| N5 no favourite mark under reduced motion | `70f5198` | the vignette goes and nothing takes its place |
| N6 a mouse drag starts a native link drag | `011f078` | the anchors were draggable |
| N7 the tag popover is absent and unlisted | `887b2bf` | the mount log named the smaller of the two popovers |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998. Dark, not lite.
  The user's live card configuration off the body, unchanged all round:
  `refract-minimal-cards`, `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`, `refract-pc-hide-score`,
  Ascension installed and enabled. Card signature
  `tR--s-------------|t|rating,age,o,scenes`.
- **The theme's deploy directory was never written to.** One dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-zz-ff2-dev\`, carrying only this
  lane's `pages-front` bundle with its setting key and its diagnostic globals
  rewritten: `refract.ownFrontPage` becomes `refract.ff2Front` and
  `__refractFront` becomes `__refractFf2`. The theme ships this bundle from
  1.25.0, so without that rename two copies of the same component are on the
  page and nothing in the output says whose canvas was measured. With it,
  every run reports `laneRows: 3, themeRows: null` and the theme's copy logs
  `falling back to the theme front page: setting off`: this lane's build drew,
  the theme's registered and stood down. The plugin is removed at the end of
  the lane.
- No CSS rule was deleted this round, so the one thing a CSS dev plugin cannot
  demonstrate never came up: the bundle's stylesheet is byte-identical to the
  theme's.
- Probe port **9255**, `PROBE_LANE=front-fixes-2`, a private copy of
  `probe.js` and `stamped.sh` in this session's scratchpad. Every setting
  **locked** on `Storage.prototype` rather than merely set, per the empty-card
  lane's finding. The write guard on every run. The seeds lock two keys, not
  one: `refract.ff2Front` on and `refract.ownFrontPage` off, so the theme's
  copy is explicitly told to stand down rather than left to a default.
- The harness copy started from the reviewer's, which already had
  `PROBE_SETUP`, `PROBE_SHOT_PRE`, `PROBE_HOVER`, `PROBE_CLICK`, `PROBE_DRAG`
  and `PROBE_MEDIA`. This lane added three things it needed:
  - `PROBE_CLICK_MODS`, CDP's modifier bitmask, carried on every event of the
    click sequence. Without it a ctrl-click is a plain click and N1's "the
    modified click was always correct" cannot be shown.
  - a `js:` form for `PROBE_CLICK`, the same one `PROBE_HOVER` has, so a click
    lands on the element the setup picked rather than on an index into a
    document-wide query.
  - `PROBE_TARGETS`, which lists every browser target after the click. A
    ctrl-click's new tab is a second target; without reading the target list
    there is no way to say what URL it opened.
  - a `pre-logs2.js` with a 600-character cap. The shared `pre-logs.js`
    truncates at 160 and the mount log's not-drawn list is longer than that,
    which is why round 1's reviewer had to re-capture it.
- After the last run the server's `configuration { ui }` holds 52 `refract.*`
  keys, **none** of them an `own*`, `webgl*` or `ff2*` preview key,
  `frontPageContent` still has its three entries and `ratingSystemOptions` is
  still `{starPrecision: tenth, type: stars}`. Nothing was written.

---

## N1: the path, not the anchor's absolute href

Commit `707e28e`, committed first and alone, as the review ranks it.

`pages-front/src/row.ts` built each sub-link with `a.href = '/studios/' + id`
and then handled it with `this.onCardClick(e, a.href)`. **`a.href` is the IDL
property**, which returns the resolved absolute URL rather than the attribute,
so the router was pushed a string carrying the whole origin. React Router
treats a string with no leading slash as relative to the current path, and the
result is a route that matches nothing. The card hit beside it was always
correct because it passes `item.href`, a plain path off the data.

Both sites now keep the path in a local and hand the same string to the anchor
and to the handler.

**Measured, 1440, dark, a real pointer click on the first fully visible studio
logo and the first fully visible performer avatar in row 0.**

| | before | after | the theme, same links |
|---|---|---|---|
| studio: `location.pathname` | `/http://localhost:9998/studios/182` | **`/studios/182/scenes`** | `/studios/182/scenes` |
| `document.title` | `Stash` | **`Blacks on Blondes \| Studios \| Stash`** | the same |
| `body.innerText` length | **0** | 1,515 | |
| cards on the landing page | **0** | **40** | 40 |
| document nodes | 349 | 4,320 | |
| avatar: `location.pathname` | `/http://localhost:9998/performers/702` | **`/performers/702/scenes`** | |
| `document.title` | `Stash` | **`Asteria Jade \| Performers \| Stash`** | |
| `body.innerText` length | **0** | 4,580 | |
| cards on the landing page | **0** | **40** | |
| uncaught errors | 0 | 0 | |

`shots/n1-blank-vs-studio.png`: the same click, before and after, at 1440. The
left frame is the whole document, and it is a navbar over nothing.

**The modified click was always correct and still is.** With
`PROBE_CLICK_MODS=2` (ctrl), the browser target list after the click reads

```
[{"type":"page","url":"http://localhost:9998/studios/182/scenes?sortby=date"},
 {"type":"page","url":"http://localhost:9998/"}, ...]
```

so a second tab opened at the right URL while the measured page stayed on `/`
with its three canvases and 24 hits intact. The same for a performer avatar
(`.../performers/702/scenes?sortby=date`). This is why the fault survived
round 1: `href`, `title` and `aria-label` all read correctly, ctrl-click and
middle-click both worked, and only the plain left click was broken.

**A control, so "40 cards" is not read as this lane's doing.** A direct
navigation to `/performers/702` produces the same document the click now
produces: same path after Stash's own tab redirect, same title, 792 nodes
against the click's 795.

**Scope.** `grep` finds the pattern at exactly the two sites in `row.ts` and
nowhere in `grid`, `grid-scenes` or `grid-entities`, which matches the
review's own scoping. Nothing shared was touched.

---

## N5: the favourite heart shows at rest under reduced motion

Commit `70f5198`.

In this layout the twinkling vignette is the favourite indicator and the heart
icon is hidden at rest, which is `16_playing_card.css`'s own intent.
`prefers-reduced-motion` drops the vignette, and with the icon hidden too a
favourited card then says nothing at all. P5 allows an effect to disappear; it
does not allow the fact behind it to disappear, and 6.22 rule 2 wants the
states distinguishable.

`syncHeart` in `pages-front/src/renderer.ts` now shows the heart when the card
is a favourite and motion is reduced. It is the sprite the hover state already
draws, at the resting size, and it sits under the tier ribbon, so nothing new
appears and nothing is occluded. The unfavourited card is untouched. The
performer grid has done exactly this since grid-fixes-2 finding 8
(`grid/src/renderer.ts`), so the two surfaces now answer the question the same
way, which is what the ledger asked for.

**Measured, 1440, dark, `prefers-reduced-motion=reduce` emulated from before
first paint, row 2 (the `fav` saved filter, confirmed: 8 favourite buttons,
8 with `aria-pressed="true"`, against 8 and 0 in the row above).** The count
is heart ink inside the 64px box the plate draws the heart into, using a
predicate tight enough that a photograph does not pass it.

| card | before | after |
|---|---|---|
| favourite 1 | **0** | **1,489** |
| favourite 2 | **0** | **641** |
| favourite 3 | **0** | **494** |
| favourite 4 | **0** | **1,489** |
| the four unfavourited cards in row 1 | 0 | **0** |

The spread among the four is the heart's pink glow compositing over lighter and
darker thumbnails; the heart itself is one sprite.

`shots/n5-card-before-after.png`: a favourited card at 1x, reduced motion
before, reduced motion after, and the same card class with motion allowed. The
first frame is the finding: a favourited performer with no mark of any kind.
The third shows what reduced motion takes away, which is why something has to
replace it.

`shots/n5-heart-faces.png`: the hover face beside the new resting face at 3x.
Same sprite, and the hover one is the larger of the two because
`setHeartHover` adds 6px; both draw under the tier ribbon.

The row's own order is a fresh `sortby=random_<seed>` on every load, which is
Stash's and is identical with the switch off, so the four cards are four
different favourites before and after. That is why the measurement is "every
favourite on screen" rather than one named card.

---

## N6: the row's anchors are not draggable

Commit `011f078`.

`.refract-front-hit` is an `<a href>`, and an anchor is draggable by default.
A mouse drag on the row raised `dragstart`, the browser took the pointer
stream for a native link drag, and the row's own drag-to-scroll received four
`pointermove`s and no `pointerup`: it added `.refract-front-dragging` and then
never moved. The row advertises drag-to-scroll (`touch-action: pan-y`, a drag
class, a `suppressClickUntil` window), so it keeps the gesture.
`draggable = false` on the hit and on both kinds of sub-link is the whole fix.

**Measured, 1440, dark, a real pointer: press at (700, 252) on row 0, move
-360px in 30 steps 16ms apart, release.**

| | before | after |
|---|---|---|
| events on the strip | `pointerdown`, `mousedown`, **`dragstart`** | `pointerdown`, `mousedown`, `pointerup`, `click` |
| `pointermove`s | **4** | **62** |
| `.refract-front-dragging` seen | yes | yes |
| carousel fill width | 28.31 -> **28.31** | 28.31 -> **59** |
| head card | `/scenes/199138` -> unchanged | `/scenes/199138` -> **`/scenes/199126`** |
| `location.pathname` after the drag | `/` | `/` |
| `a.draggable` / computed `-webkit-user-drag` | `true` / `auto` | **`false` / `none`** |
| uncaught errors | 0 | 0 |

One card advanced, and the drag did not navigate: the `suppressClickUntil`
window swallows the click that follows a drag, which is why the `click` in the
after column changes nothing.

Two more shapes of the same gesture, after: 200px over 10 steps 45ms apart
advances one card (fill 28.31 to 59, `/scenes/199138` to `/scenes/199126`), and
+360px rightward advances the other way (fill 28.31 to 1416, `/scenes/199138`
to `/scenes/199122`). Neither navigates. A plain click on a card still opens
the scene (`/scenes/199138`, title `In Awe Of Its Size | Scenes | Stash`).

**Not fixed here, and it is the theme's:** the same drag on the theme's own
carousel navigates to a scene the user did not ask for, which the review
measured and which is worse than what this page did. That is refract.js's
carousel, not this bundle.

---

## N7: the tag popover is named in the not-drawn list

Commit `887b2bf`.

The theme's tag pill opens a popover of per-tag links. Measured on the first
card of row 0 with a real pointer held on the pill: the popover holds **15 tag
chips**, each its own anchor (`Big Dick` -> `/tags/58`, `Big Tits` ->
`/tags/14`, `Black` -> `/tags/172`, and so on), and the page as a whole carries
75 such popovers and 2,601 tag anchors. On the owned page the same hover, at
the pill's own painted position (card-relative x 223.67, in the bottom band),
produces **0 popovers and 0 tag links**. The count is still drawn and the pill
is inside the card's hit rect, so clicking it opens the scene, which is where
the theme's pill anchor points too; what is gone is the fifteen links.

The mount log's not-drawn list named the performer popover and not this one,
which is the larger of the two. It now names both:

```
[refract-front] not drawn yet: Ascension's rank badge and score; the scene
  card hover preview video and its scrubber; the performer hover popup on a
  scene card; the names are on the links; the tag popover behind a scene
  card's tag count, whose links are on the tag pages; the performer card's
  flip tab
```

Six entries against five. The entry is worded with a comma rather than a
semicolon on purpose: the list is joined with `; `, and the performer entry's
own semicolon already makes a five-item list read as six.

`shots/n7-tagpop-theme-vs-owned.png`: the same card, same pointer, theme and
owned.

**Inventory, for this log's own record.** What the owned home page does not
draw, in full:

| absent | where it went |
|---|---|
| Ascension's rank badge and score | nowhere; the plugin's own surface elsewhere |
| the scene card hover preview video and its scrubber | nowhere |
| the performer hover popup on a scene card | the names are on the avatar links, which now work (N1) |
| **the tag popover behind a scene card's tag count** | **the tag pages; the count itself is still drawn** |
| the performer card's flip tab | the performer page |

Every one of the five is in the console at mount, on this instance, verbatim.

---

## F10, F11 and F12: still documented decisions, and none is a one-line fix

The review asked whether any of the three still-open round-1 items is a
one-liner. None is, and the reasons are different in each case.

**F10, the performer card 56px wider at 390.** The owned card is 280 x 419
because the card is `20rem` and Refract's own phone rule only takes it to
`width: 100%` below 576px, where the strip is still wider than the card. The
theme's 224 x 338 is what slick's shrink-to-fit measurement happened to
produce at that width, not a number anyone chose, and copying it would be
copying an accident into a fixed constant. A one-line change is available
(`PERFORMER_CARD_REM` behind a width test) and would be the wrong change: what
the surface wants is a phone pass, which is a design decision and not a parity
one. Unchanged and still open.

**F11, the scene row 6.13px taller.** 282.80 against 276.67, at 1440, 968 and
807; 263.19 against 257.06 at 600 and 390. This round produced the cleanest
evidence yet for what it is, in **one document**: on the eleven-row page, rows
8, 9 and 10 fall back to Stash's own carousel, and row 9, a scene row, measures
**276.7** while the eight canvas scene rows in the same document measure
**282.8**. So the difference is slick's `.slick-list` clipping its slides six
pixels short of the card plus its margins, measured side by side rather than
across two builds. Reproducing it means clipping the strip six pixels into the
card, which would cut the hover rim `STRIP_PAD` exists to protect. Documented,
unchanged, and a fix would be a regression.

**F12, `prefers-reduced-transparency`.** There is nothing to make one-line:
the canvas card has no `backdrop-filter` to drop, the DOM card is already
`backdrop-filter: none`, and its stat pills keep `blur(6px)` under the query,
so the owned page and the theme's page are equivalent under it. Re-measured
this round with the feature emulated from before first paint: signature
`tR--s-------------|t|rating,age,o,scenes`, unchanged, 3 canvases, 448 nodes,
0 errors, which is the plain dark run to the node. The documented equivalence
stands.

---

## The regression sweep

**Five cold loads of the real three-row page, 1440x1520**, identical every
time:

| | value |
|---|---|
| this lane's build drew / the theme's stood down | `laneRows: 3` / `themeRows: null` |
| canvases | 3 |
| hit anchors | 24 |
| DOM cards | 0 |
| row heights | 282.80 / 509.80 / 509.80 |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` |
| head card | `/scenes/199138` |
| horizontal overflow | 0 |
| uncaught errors | 0 |
| document nodes | 451, five times |

**The node count is 451 and not the documented 449, and that is the box rather
than the bundle.** Six more lanes deployed dev plugins to this Stash during
the run, and they inject into the same document. Proved by an A/B on the same
minute, deploying the base bundle and this lane's build alternately into the
same dev plugin: base 448, this lane 448, base 448, this lane 448. Whatever the
absolute number is on a given hour, **this lane adds zero nodes**, which is the
invariant that means anything. Anyone re-measuring 449 exactly should first
count the `refract-*-dev` directories.

**Eleven rows**, injected read-only into the configuration response the way
round 1 did (nothing written; the server's list still has three entries), three
loads at 1440x1520:

| | value |
|---|---|
| canvases | **8**, every load |
| rows that fell back | **8, 9, 10**, every load |
| granted, document order | 0 through 7 |
| live reason on the three | `past the page limit of 8 canvas rows`, and nothing on the eight that drew |
| uncaught errors | 0 |

Row 10 reads 500 rather than 509.8 on two of the three loads, which is
`contain-intrinsic-size` on a row `content-visibility` has never painted and is
the same 500 the theme's own eleven-row page reports.

**The five widths, dark**: three canvases and no horizontal overflow at every
one, hits and row heights the review's own numbers.

| width | nodes | canvases | hits | row heights | overflow | errors |
|---|---|---|---|---|---|---|
| 1440 | 448 | 3 | 24 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 968 | 438 | 3 | 20 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 807 | 434 | 3 | 18 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 600 | 427 | 3 | 15 | 263.19 / 490.19 / 490.19 | 0 | 0 |
| 390 | 427 | 3 | 15 | 263.19 / 490.19 / 490.19 | 0 | 0 |

**Modes.** Light still falls back cleanly (0 canvases, 270 DOM cards,
`refract-owned-front` never applied, `falling back to the theme front page:
light mode` logged, 0 errors). Lite draws, `tRl-s-...`. Reduced motion draws,
`tR-ms-...`, and now carries the favourite mark. Reduced transparency draws
unchanged.

**Three route round trips** out to `/scenes` and back by real link clicks: 473
nodes on every return, exactly one canvas per row on every return, 24 hits, 0
DOM cards, **0 orphaned `.refract-front-hit` and 0 orphaned canvases**, history
growing by one per navigation so every trip was client-side, 0 errors. This one
matters more than usual after N1, because the fix changes what is handed to the
router.

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before every commit (this lane does not touch `refract.js`). `tsc --noEmit`
and `vite build` clean in `pages-front` before every commit, dist committed
with its source. Nothing under `grid/`, `pages/`, `refract.js` or `css/` was
touched.

## For the overseer

1. **N2, N3 and N4 are grid-fixes-3's**, in `grid/src/plate.ts`, and this lane
   deliberately left them alone. They are still open at the end of this lane
   unless that lane closed them.
2. **The theme's own carousel navigates on a mouse drag.** Under N6: the same
   gesture that this page now scrolls opens a scene on the theme's slick row,
   whether or not `dragstart` is suppressed. It is refract.js's and it is a
   worse fault than the one this lane fixed.
3. **`__refractFrontGates().config.ascension` still reads `false`** on an
   instance where Ascension is installed and enabled, while the mount log
   correctly names it. Round 1 fixed the log and not the read-out; this lane
   was not asked for it and did not take it.
4. **F10 wants a phone pass**, not a parity fix. Under F10 above.
5. **Node counts on this box are not comparable across hours** while six lanes
   deploy dev plugins into the same Stash. Compare a base build and a candidate
   build back to back, in the same minute, through the same dev plugin.
