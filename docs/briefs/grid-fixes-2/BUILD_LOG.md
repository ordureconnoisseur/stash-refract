# grid-fixes-2 build log

Thirteen findings from `docs/briefs/review-grid/REVIEW.md` (branch
`review-grid`, commit 0512ac7), fixed in `grid/src` with the dist rebuilt.

Branch `grid-fixes-2`, worktree `C:\Users\ethork\Projects\stash-refract-gridfix2`,
based on `entity-pages` at 1faf456.

This lane wrote nothing outside `grid/src`, `grid/dist` and
`docs/briefs/grid-fixes-2/`. `refract.js` was not touched. `pages-front` and
`grid-scenes` were type-checked against the changed shared code and left
alone.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998. The user's live
  card configuration read off the body on every run: `refract-perf-layout-card`
  (playing card), `refract-flourish-tiers` (Extravagant),
  `refract-rating-system-stars`, `refract-purple`, Ascension installed. Dark,
  not lite. Stash's star precision, read off `configuration.ui`, is `tenth`.
- The theme's deploy directory was never touched. Everything here was measured
  through this lane's own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-gridfix2-dev\`, which loads nothing
  but this bundle with its setting key rewritten from
  `refract.webglPerformerGrid` to `refract.gridfix2Dev`, a key nothing else in
  the repo or in any installed plugin writes.
- Probe port 9256, `PROBE_LANE=grid-fixes-2`, a private copy of `probe.js` and
  `stamped.sh` in this session's scratchpad. Every run carried the write guard.
- Every run seeded ELEVEN keys explicitly and LOCKED them on
  `Storage.prototype` (get, set and remove): this lane's own dev key on, and
  `webglPerformerGrid`, `webglSceneGrid`, `webglEntityGrids`, `frontfixGridPg`
  and the five `own*Page` keys all off. The lock matters because refract.js
  pulls the server UI config a beat after boot and writes every
  `REFRACT_SYNC_KEYS` value back over localStorage; a plain `setItem` seed is
  silently reverted and nothing in the numbers says so.
- Two other lanes' dev plugins are installed and also register on
  `PerformerCardGrid`. Stash 0.31 CHAINS `instead` functions rather than
  refusing the second, so the one whose key is off calls `next()` and this
  one draws. The console shows both registrations on every run and exactly one
  "drawing the WebGL grid".

**No writes escaped.** After the run that clicked two hearts,
`{ configuration { ui } }` holds no `gridfix2Dev`, no `webglPerformerGrid` and
no other lane's preview key, and `refract.pcPills`, `refract.pcCountryMode` and
`refract.accent` are still the user's own values despite three runs seeding
different ones. Performers 1691 and 1310, whose hearts were clicked, both read
`favorite: false` on the server afterwards.

The one console error in every run, `configurePlugin` rejected in Apollo, is
the write guard answering a settings sync locally. It is present with the grid
switched OFF as well, so it is the harness and not the grid.

---

## 1. The rating pill showed a number the user's own Stash never shows

`grid/src/plate.ts`, `settings.ts`, `pluginApi.ts`, `index.ts`.

The DOM card does not print `rating100`. It reads the class off Stash's
rendered banner and unwinds two quantisations, and the port did neither.

1. `RatingBanner.tsx` at v0.31.1 writes `rating-${round(rating/20)}` in the
   LEGACY case (stars AND full precision) and
   `rating-100-${Math.trunc(rating / 5)}` in every other case, including half,
   quarter and tenth stars and decimal mode alike. That second form
   TRUNCATES to a twentieth of the scale.
2. `initPerformerCards` parses it back: `rating-100-N` becomes `N * 5 / 10` on
   refract's 0-10 scale, `rating-N` becomes `N * 2`. Stars mode halves and
   rounds to two decimals; decimal mode prints the 0-10 value as it stands, so
   82 is "8" and not "8.2".

`plate.ts` did `Math.round((rating100 / 20) * 100) / 100`, which is the raw
value, and `(rating100 / 10).toFixed(1)` in decimal mode, which is both the
wrong number and the wrong format.

The precision is the one part of the rating system refract.js does not publish
as a body class, and its own comment says why: the banner is ambiguous between
every non-legacy mode. `settings.ts` now holds it, read once from
`configuration { ui }` at registration; it is part of the config signature, so
a late answer rebakes within the 250ms config poll rather than leaving a wrong
number on screen. Stash's own default, full precision, is the starting value.

**Measured**, `/performers?perPage=40` at 1440 dark, the whole page walked by
scrolling so all 40 cards were compared, canvas against the DOM card's own
rendered text:

| | value |
|---|---|
| rated performers on page 1 | 14 |
| rating mismatches | **0** |
| all pills compared (rating, age, o count, scenes) | 152 |
| pill mismatches, value and dim state | **0** |

Abella Danger reads 4.75 on both, where the review measured 4.75 against 4.9.
Two cards on the page have no pill with a value and neither build draws a
strip, so there is nothing to compare on those.

Decimal mode is derived from the same two steps and is not exercised here: the
user's Stash is on stars, and flipping the server's rating system to measure
it would be a write.

## 2. A performer with no image was a blazing white silhouette

`grid/src/renderer.ts`, `bakeThumb`.

`css/03_cards.css:174` recolours Stash's default silhouette in place with an
feFlood filter, the accent at `flood-opacity: 0.55` composited `in` against the
source. It is gated on `img[src*="default=true"]` and the canvas has no `img`.

`source-in` with the accent at 0.55 is the same arithmetic as the feComposite:
the result takes the fill's colour and the product of the two alphas.

**Measured** over the same 160x200 torso region of card 1
(`1cunningkitten`), 1440 dark:

| | mean rgb | max luminance | pixels over luminance 110 |
|---|---|---|---|
| canvas, before (review) | 252,252,252 | 255 | 16,248 |
| canvas, after | **70,48,98** | **107** | **0** |
| DOM | 70,47,93 | 109 | 0 |

Within five levels on every channel, against a bar of ten.
`shots/placeholder-canvas-dom.png`.

## 3. The heart vanished the moment the pointer touched it

`grid/src/grid.ts`, `mount`.

The favourite button is a sibling of the hit anchor rather than a child, for a
good reason (a button inside an anchor is invalid HTML and gives assistive
technology two interactive elements on one node). Moving onto it therefore
fired `pointerleave` on the anchor, the card stopped being hovered, and the
renderer stopped drawing the heart.

The card's hover state is now the UNION of its parts rather than one element's
own: every interactive part registers into one `Set` on enter and drops out on
leave, and the card is hovered while the set is not empty. Boundary events fire
leave-then-enter, so crossing from the card body onto the heart never empties
it. This is the only change made to the heart's hover behaviour; the rest of
its drawing is the front-fixes lane's.

**Measured** with a REAL pointer (`Input.dispatchMouseEvent`), the same 48.4px
heart box at (230, 154.6), card 1 at 1440 dark:

| pointer | box mean luminance | p99 | mean abs diff vs rest |
|---|---|---|---|
| nothing hovered | 34.33 | 38.0 | - |
| over the card body | 59.73 | 167.0 | 25.50 |
| **over the heart itself** | **66.27** | **168.0** | **32.05** |

The review measured 0.00 for that last row. `shots/heart-rest-body-itself.png`
is the three crops.

## 4. `refract.pcPills` was ignored, silently

`grid/src/settings.ts`, `plate.ts`.

The card customiser's front-pill slot list is six slots from a twelve-item
catalogue, and the canvas drew the historic four whatever it said.

`refract.pcPills` has no body class: refract.js reads the key straight out of
localStorage and turns it into DOM. So reading the key here is not a second
reader of a published fact, it is the only reader this surface can have short
of refract.js publishing a class, and the parse is refract.js's own character
for character (unknown key dropped, repeat dropped, capped at six).

Every value in the catalogue is already on the `performers` prop Stash hands
the override, so nothing needed a query and no roster falls back:

- height, weight and measurements straight off the record;
- career rebuilt from `career_start` and `career_end` through Stash's own
  four-case `FormatYearRange`, then refract.js's `refractCareerLabel`;
- images, galleries and groups from their counts, tags from `tags.length`.

Eight new pill marks were drawn for the new slots, in the dock's own family
(6.12), for the reason the heart already records: a glyph would be substituted
by a colour emoji on Windows and a colour emoji ignores `fillStyle`.

**Measured**, `refract.pcPills = height,career,tags,galleries` seeded and
locked, both builds cold at 1440 dark, all 40 cards:

| | strip drawn |
|---|---|
| DOM card | `HEIGHT 162 cm` `CAREER 12 yrs` `TAGS 28` `GALLERIES 1` |
| canvas card, before (review) | `RATING 5` `AGE 30` `O COUNT -` `SCENES 15` |
| canvas card, after | `HEIGHT 162 cm` `CAREER 12 yrs` `TAGS 28` `GALLERIES 1` |

96 pills compared across the page, **0 mismatches** in value or dim state.
Sixteen cards have no value in any of those four slots and neither build draws
a strip.

## 5. The disambiguation was gone from the banner and the label

`grid/src/plate.ts`, `grid.ts`.

`PlateSubject` had `name` and no `disambiguation`, and the hit anchor's
`aria-label` was `p.name` too, so the accessible name lost it as well.

It is drawn where refract.js draws it, inside the banner's own name span:
`0.68em`, weight 400, tracking 0.01em, opacity 0.72, with a 0.32em lead. Inside
rather than beside, because the fit ladder has to measure the pair and shrink
them together instead of pushing one off the edge; the ladder now measures both
runs.

**Measured**, page 1 at 1440: one card carries a disambiguation, id 346, and
the canvas banner reads "Aella Aella Girl" against the DOM's "Aella" +
"Aella Girl" in two spans. The hit anchor's `aria-label` carries it too.

## 6. The country caption and the Scenes pill are links again

`grid/src/plate.ts`, `grid.ts`, `style.css`.

`bakePlate` now reports where it drew each clickable thing, and the controller
lays a transparent anchor over each one when the plate lands (the plate is
baked a few frames after the card mounts, so the geometry only exists then).

The URLs are Stash's own, through `PluginApi.utils.NavUtils`, not rebuilt here:
the criterion encoding, the reserved-character escaping and the default sort
all belong to Stash and have changed between releases (P4). With no NavUtils
there is simply no extra anchor, which is the state this started in. The tag
count is deliberately not a link: in Stash it is a hover popover, and
refract.js draws its pill as a plain readout for the same reason.

**Measured** at 1440 dark, hrefs compared byte for byte against the DOM card:

| | canvas | DOM |
|---|---|---|
| hit-layer element kinds | 4 | n/a |
| `.refract-grid-sub` anchors, 20 mounted cards | 32 | n/a |
| Scenes hrefs identical to the DOM's, first 5 cards | **5 of 5** | |
| country href, card 201 | `/performers?c=(%22type%22:%22country%22,%22modifier%22:%22EQUALS%22,%22value%22:%22US%22)&sortby=name` | identical |

The anchors are inserted after their own card's check button rather than
appended, so Tab reaches a card's country and Scenes links with the card;
appending put every sub-anchor in the page after every card's.

## 7. There is a way into a selection with the mouse

`grid/src/renderer.ts` (`bakeCheck`, `syncCheck`), `grid.ts`, `style.css`.

The review found 40 `.card-check` elements on the DOM grid and none here, and
the hit layer held exactly two element types. The only routes in were "Select
All" in the toolbar's ellipsis menu and Space on a keyboard-focused card.

The tick used to be baked into the selection frame, which meant it existed only
while the card was already selected: there was nothing to aim at to select one.
It is now its own sprite on the DOM checkbox's own geometry (03_cards.css:
`top/left: 0.5rem`, `1.25rem` square, a disc, `1.5px solid rgba(255,255,255,.35)`
over `rgba(0,0,0,.3)`, and checked it fills the accent with Stash's own tick
path at 58%), visible when the card is hovered or checked, with a larger
transparent target under it. `role="checkbox"` rather than a real input:
Stash owns the selection and this forwards to it.

**Measured** at 1440 dark:

| | canvas | DOM |
|---|---|---|
| check targets on 20 mounted cards | **20** | 40 (all cards live) |
| target offset from the card's own corner | dx 0.00, dy 0.00 | same |
| check box, rest to hover, mean abs diff | **21.16** | 10.00 |
| real click at (32, 157): Stash's toolbar reads | **1** | 1 |
| `aria-checked` / `aria-selected` after that click | 1 / 1 | 1 checkbox |

`shots/check-rest-hover.png` is the four crops: canvas rest, canvas hover, DOM
rest, DOM hover.

## 8. Reduced motion no longer removes the only favourite indicator

`grid/src/renderer.ts`, `syncHeart`.

In this layout the twinkling vignette is what says "favourite" and the icon is
hidden at rest, which is `16_playing_card.css`'s own stated intent. Reduced
motion takes the vignette away, and with the icon hidden too a favourited card
said nothing at all. P5 lets an EFFECT disappear; this is information, and 6.22
rule 2 wants the states to stay distinguishable.

Ruling taken from the brief: with motion reduced the favourite's heart shows at
rest, static and with no heartbeat. One condition, and nothing else about the
heart's rest or hover drawing was touched.

**Measured** on an untiered favourite (Remi Raw, id 1072, no rating so no
ribbon crossing the box), 48.4px heart box at rest, 1440 dark:

| | mean luminance | p99 |
|---|---|---|
| canvas, reduced motion, favourite | **163.63** | 255 |
| canvas, motion allowed, favourite (the vignette) | 169.15 | 228 |
| canvas, reduced motion, NOT favourite | **34.33** | 38 |
| DOM, reduced motion (its static halo layer) | 169.17 | 245 |

`shots/favourite-reduced-motion.png`. Worth recording for whoever revisits it:
the DOM's reduced-motion indicator is a STATIC HALO layer, not the heart icon,
so the two builds now say the same thing in different words. Drawing a static
vignette instead would be closer to the DOM; the ruling named the heart.

## 9. A partial row is centred, as Stash centres it

`grid/src/layout.ts` (`rowOriginX`, `cellRect`, `computeLayout`), `grid.ts`.

Stash's container is a flex row with `justify-content: center`, and flex
centres EVERY line, not just the full ones. `computeLayout` centred the full
column set once and left every short line hard against the left edge.

The maths is the expression the full row already used with the row's own card
count in place of `cols`: from the content box's centre, back off half the
row's pitch, then add the card's 5px margin. `mount` now places through
`cellRect` rather than from `originX`, so there is one reader.

A CSS grid does not centre its last row, which is what the mobile layout wants
and already had, so the centring is flex-only.

**Measured** at 1440 dark, canvas against the DOM grid:

| results | canvas card x | DOM card x |
|---|---|---|
| 1 (`alehia`) | **583.39** | 583.41 |
| 3 (`aika`) | 300.19, 583.39, 866.59 | 300.22, 583.41, 866.59 |
| 9 (`abella`), second row | 158.59, 441.80, 725.00, 1008.19 | 158.63, 441.81, 725.00, 1008.19 |

The review measured 17 for the single result, 566px left of where it belongs.

At 390 with 3 results, grid mode, both builds put the cards at 20.39 / 198.50 /
20.39: left aligned in their tracks, unchanged and correct.

**A DOM reading that looks like a mismatch and is not.** The first card of the
9-result page reads 13.52 on the DOM and 17 on the canvas. That card is Abella
Danger, who is Legendary and therefore scaled by `refractCardFloatLegendary`
(281.7px wide against 273.2), which moves her left edge out by about 4px. The
same thing accounts for the DOM's card 6 at 13.09 on the 40-card page. It is
the tier float, not the layout.

**For the entity grids lane:** `grid-entities/src/layout.ts` carries a copy of
this module with the same fault. `rowOriginX` and the `count` and `centreX`
fields on `GridLayout` are the whole of the fix, and its `mount` needs to place
through `cellRect` the way this one now does.

## 10. Legendary has its second and third colour, Perfect its rainbow

`grid/src/renderer.ts`, `bakeOverlay`, `bakeRibbonLabel`, `perfectTint`,
`bleedSpec`.

`tiers.ts` has carried `color2`, `color3` and `rainbow` since it was written
and the ribbon bake used none of them. The stops are now
16_playing_card.css's own, per tier, and so are the two border rules and the
glow pair.

Perfect's letters move: `refractPcPerfectText` runs a 200%-wide rainbow across
them on a 6s loop, and a baked texture cannot. The label is therefore baked
once in white with its black drop onto a small texture of its own, drawn as a
rotated sprite over the sash, and tinted per frame through the CSS's own five
stops. Under reduced motion there is no separate sprite at all: the overlay
keeps the letters, static, in the rainbow it already carries. P5 lets the
movement go, not the colour.

The per-tier inner bleed went with it. `03_cards.css` writes one inset per
breathe animation and they are not the same inset: the base pair is
`12px 1px rgba(bright,.32)` to `18px 2px rgba(bright,.55)`, Legendary's is
`18px 2px rgba(color,.42)` to `24px 3px rgba(color,.65)` IN THE TIER COLOUR,
and Perfect's is `20px 3px rgba(white,.55)` to `28px 4px rgba(white,.8)`. All
six used the base numbers, which left the two loudest tiers reading cooler than
the cards beside them.

**Measured**, rating sort, 1440 dark, four samples along the sash:

| | samples |
|---|---|
| Legendary, canvas before (review) | flat 244,114,182 |
| Legendary, canvas after | 135,129,181 / 120,143,215 / 120,131,220 / 129,144,229 |
| Legendary, DOM | 104,104,139 / 117,127,182 / 126,128,199 / 136,139,211 |
| Perfect, canvas after | 253,209,142 / 188,202,168 / 143,186,202 / 229,171,239 |
| Perfect, DOM | 243,208,150 / 165,177,194 / 170,167,215 / 195,179,216 |

The hue cycle, same label box, two frames 1.8s apart:

| | mean abs diff |
|---|---|
| motion allowed | **10.44** |
| reduced motion | **0.00** |

`shots/ribbons-perfect-legendary.png` is the four aligned crops.

## 11. The tiered card's pills are a light glass

`grid/src/plate.ts`, `drawPill`.

16_playing_card.css gives the pill
`linear-gradient(135deg, rgba(badge-color,.42), rgba(badge-color,.22))` over
the picture, with no dark layer anywhere in it. This bake put a
`rgba(10,12,18,.42)` plate in first and came out darker than the image behind
it. The plate is gone and the tier gradient is in its place.

The ground shadow had to change technique with it: a canvas shadow takes the
source's alpha, so casting it off the translucent fill would leave almost
nothing, and filling opaque first would put the dark plate back. It is now cast
by an opaque shape drawn inside a clip that excludes the pill itself.

**Measured** on the same Legendary card (Abella Danger), rating sort, 1440
dark, reduced motion so both builds hold still:

| | pill interior, median luminance | image just below the pill |
|---|---|---|
| canvas, before (review) | 67 | 73 |
| canvas, after | **111.3** | 77.3 |
| DOM | 159.3 | 176.3 |

The direction is now the DOM's: the pill is lighter than what is behind it,
where it used to be darker.

**What is NOT closed, measured and reported rather than tuned.** The DOM's
whole tiered card is much brighter than the canvas's, which is why its
absolute numbers are still higher. That is not the pill's fill. On a dense row
of tiered cards each card is washed by its neighbours' halos: Legendary's outer
layers reach `0 0 140px` and Perfect's `0 0 180px`, against the canvas's baked
glow, which stops at 130px and lower alphas, and the canvas draws each card's
glow into its own sprite. It is a glow-calibration question on a surface the
review passed, and it wants its own measurement rather than a guess here.
`shots/pills-canvas-over-dom.png` shows both strips.

## 12. The country flag is the theme's round chip

`grid/src/plate.ts`.

The canvas drew the raw `fi fi-xx` bitmap at the caption's height, letterboxed
and square. `03_cards.css` builds `.refract-flag-chip` from the stat pill's own
recipe at disc scale and says why: a flat 1px border in the base colour read as
a sticker on a card whose every other object is neon. So 28px, 2px in the
BRIGHT variant, an inset white hairline, an inset bloom, three glow layers at
10 / 22 / 40 (the pill's 14 / 32 / 64 taken to three quarters, the ratio of the
two shortest sides), a ground shadow, `background-size: cover` and
`background-clip: padding-box`. No tint over the artwork: the chip's content IS
the picture.

The chip's bottom shares the caption's line bottom, because the chin is a flex
column pinned to the card's bottom and the taller line grows up into the
picture without moving the strip.

**Measured**, country mode Flag seeded and locked, 1440 dark, card 201:

| | x | y | size |
|---|---|---|---|
| canvas | 592.1 | **468.1** | 28 x 28 |
| DOM | 592.1 | **467.9** | 28 x 28 |

0.2px apart. Over the 32px box around the chip the two builds differ by a mean
of 18.6 channel levels, which is the picture behind it and the DOM's brighter
surround (finding 11); the disc, the ring and the flag crop are
indistinguishable. `shots/flag-chip-canvas-over-dom.png`.

## 13. The focus ring is the house ring, from the tokens

`grid/src/style.css`.

The sheet asked for a fixed white on the hit anchor and a fixed pink on the
favourite button. The shipped ring was the accent anyway, because a refract
global rule was winning, and `refract-grid.css` loads last in `refract.yml` so
which rule wins is not obvious from source order either. P2 says nothing may
depend on a hue and 6.6 says focus is an accent event, so the sheet now says so
itself, with the accent's own fallback for a load without the theme's tokens.

**Measured** with real Tab presses, 70 of them, reading
`getComputedStyle(activeElement).outlineWidth + outlineColor`:

| accent preset | ring on hit / fav / check / sub |
|---|---|
| purple (the user's) | `2px rgb(192, 132, 252)` on all four |
| green | `2px rgb(74, 222, 128)` on all four |

The same value Stash's own toolbar buttons report in each preset. Following the
accent across a swap is what says it is no longer right by accident.

---

## What this cost, and what it did not change

| | review's baseline | after |
|---|---|---|
| document nodes, 1440, 40 cards | 564 | **638** |
| canvases / roots | 1 / 1 | 1 / 1 |
| hit-layer element kinds | 2 | 4 |
| card width / columns / total height at 1440 | 273.19 / 5 / 3350 | 273.20 / 5 / 3350.4 |
| `document.scrollHeight` at 1440 | 3607 | 3607 |

74 more nodes on a 40-card page, all of them in the hit layer: one check target
per mounted card and one to two link anchors. That is the price of P6, and the
DOM grid's own count on the same page is 3,569.

Widths swept at 1440, 968, 600 and 390: one canvas and one root at every stop,
flex above 600 and grid at 600 and below, no console error beyond the guard's
own. Light mode still falls back with `falling back to the DOM grid: light mode`
logged.

The config signature gained two fields, the star precision and the pill roster,
APPENDED after a separator rather than inserted, so the nine leading positions
three build logs and a review quote still read the same:
`t--s-----|t|rating,age,o,scenes`.

## The diagnostics object gained three read-outs

A canvas has nothing to query, and both the wrong rating and the missing
disambiguation were faults only a comparison against the DOM card's own text
could find. `__refractGrid` now also carries `checkTargets`, `subLinks` and
`cards`, the last being the banner line and the stat strip of every mounted
card, read back through the same two functions the bake reads them through.

## Overlaps with the front-fixes lane, for the merge

The brief put the stat strip material in `plate.ts` and the heart's drawing in
`renderer.ts` under that lane, and three findings here land in both:

- **Findings 1, 4 and 11 rewrite the stat strip's values and its fill.**
  `formatRating` became `ratingDisplay`, `pillsFor` became roster-driven, and
  `drawPill`'s ground fill changed. The pill's geometry, its ladder, its halo
  chain, its label and value passes and its icons' drawing are untouched.
- **Finding 3 is the hit layer, not the renderer.** `setHover` is called from
  one more place; `syncHeart`'s rest and hover drawing is unchanged.
- **Finding 8 is one condition inside `syncHeart`**, the reduced-motion clause,
  and nothing else in it.

The hover lift and the rim warm (the review's F4) were left alone entirely.
