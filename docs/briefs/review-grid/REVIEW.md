# review-grid: the WebGL performer grid, reviewed on the 1.25.0 candidate

Surface: `refract.webglPerformerGrid`, drawn by `grid/dist/refract-grid.js`
through Stash's `PerformerCardGrid` patch point. Source `grid/src/`, build
logs `docs/briefs/owned-grid/` and `docs/briefs/grid-fixes/`.

Reviewed against the deployed candidate at
`C:\Users\ethork\.stash\plugins\refract\` (`DEPLOYED_FROM.txt` tail:
`4cfc936 entity-pages (overseer, v1.25.0 FINAL CANDIDATE) 2026-09-06 20:09`,
build fingerprint `af8f76128f0d` on every run in this report), served through
the auth proxy on :9998. Probe port 9239, `PROBE_LANE=review-grid`, a private
copy of `probe.js` and `stamped.sh` in this session's scratchpad. Every run
carried the write guard, the error capture and the console capture, and seeded
all nine preview keys explicitly with a pinning prescript so the server pull
could not carry a value between runs. Nothing was deployed and nothing outside
this file was changed.

Live configuration read off the body on every run: `refract-perf-layout-card`
(playing card), `refract-flourish-tiers` (Extravagant),
`refract-rating-system-stars`, `refract-purple`, `refract-pc-hide-score`,
`refract-performer-card-hover`, Ascension installed. Dark, not lite.

**No writes escaped.** After every run `{ configuration { ui } }` holds none of
`webglPerformerGrid`, `webglSceneGrid`, `webglEntityGrids`, `ownFrontPage`,
`ownPerformerPage`, `ownScenePage`, `ownStudioPage`, `ownTagPage`,
`ownGroupPage`. The one favourite click was intercepted by the guard and both
performers touched are still `favorite: false` on the server.

---

## 1. Verdict

The engineering is sound and the risky parts are the safe ones: five cold loads
are identical in every diagnostic, five navigate-away-and-back rounds leave
exactly one canvas and one root, flipping the switch four times mid-session
unmounts and remounts with no React error and no leak, all nine preview
switches on at once produce nothing in the console, and browser Back restores
the scroll position exactly where the DOM grid loses a thousand pixels. It is
safe to offer as a preview.

What would embarrass the author first is that **the rating pill shows a number
the user's own Stash never shows**: in STARS mode the DOM card reads the
quantised quarter-star value off Stash's own banner and the canvas recomputes
`rating100 / 20`, so Abella Danger is 4.75 on one grid and 4.9 on the other, on
about a third of all rated cards. Close behind it, **a performer with no image
becomes a blazing white silhouette** where the theme's own rule tints it to a
55%-alpha accent, on 234 of this library's 1,261 performers, and **the
favourite heart hides itself the instant the pointer touches it**, so the only
way to un-favourite a card is to click a target you cannot see.

The rest is a set of quiet capability losses the regressions lane closed in
`refract.js` on the same day this candidate was cut and that the canvas
reintroduces on its own surface: the disambiguation, the front-pill slot list,
the country link and the Scenes link, and the selection checkbox.

---

## 2. Findings, ranked by how often a user hits them

### F1. The rating pill shows a value Stash does not show (STARS mode)

**Steps.** `/performers?sortby=rating&sortdir=desc&perPage=40`, 1440x1000,
dark. Compare any rated card's Rating pill against the same card with the
switch off.

**What happened.** Measured across all 40 cards of page 1 (name sort) against
`findPerformers { rating100 }`:

| performer | rating100 | DOM pill | canvas pill |
|---|---|---|---|
| Abella Danger | 98 | **4.75** | **4.9** |
| Abbie Sykes | 46 | 2.25 | 2.3 |
| Adriana Chechik | 82 | 4.0 | 4.1 |
| Agatha Lyra | 42 | 2.0 | 2.1 |
| Agos TS | 58 | 2.75 | 2.9 |
| Ai Uehara | 76 | 3.75 | 3.8 |
| Alanna Pow | 83 | 4.0 | 4.15 |
| Angel Youngs | 84 | 4.0 | 4.2 |

Eight of the roughly 24 rated performers on page one. Every rating100 that is
not an exact multiple of 5 diverges, at every width and zoom, on every page.

**What should happen.** The pill should say what the DOM card says, which is
what Stash's own star widget says. `refract.js` reads the number off the live
`.rating-banner` and states the intent in the source: "show the rating chip on
a 0-5 scale to match their configured UI". Stash quantises to quarter stars;
`grid/src/plate.ts:113` does `Math.round((rating100 / 20) * 100) / 100`
instead.

**Rule.** P4 (Stash owns state; Refract presents it) and 6.1 (the rating
readout is auto-detected from the user's rating system, no second opinion).

**Tier assignment is NOT affected.** The quarter-star floor lands inside the
same tier band at every threshold, and a 40-card sweep comparing the DOM's
`refract-card-tier-*` class against `tierOf(rating100)` found zero mismatches.

**Fix: build.**

### F2. A performer with no image is a blazing white silhouette

**Steps.** `/performers?perPage=40`, 1440, dark. Cards 1, 2, 7 and 8 on the
default sort (`1cunningkitten`, `18yearoldsluttt`, `Abella Olsen`,
`Abi Angel`).

**What happened.** Measured over the same 160x200 torso region:

| | mean rgb | max luminance | pixels over luminance 110 |
|---|---|---|---|
| canvas | 252,252,252 | **255** | **16,248** |
| DOM | 69,46,91 | **79** | **0** |

234 of 1,261 performers here have no image (19%), so roughly seven cards of a
forty-card page are the brightest objects on the screen.

**What should happen.** `css/03_cards.css:174` recolours Stash's default
silhouette in place with an feFlood SVG filter at `flood-opacity: 0.55`, one
rule per accent swatch. It is gated on `img[src*="default=true"]` inside
`.performer-card` / `.refract-ph-card`, and the canvas has no `img`, so it
never matches.

**Rule.** P1 (chrome never out-saturates content), P2 (the DOM's placeholder is
the accent; the canvas's is a hue-neutral white that is the same in all eight
presets), 6.22 rule 1 (a repeated placeholder must recede, not shout).

**Fix: build.** `image_path` carries `default=true`; flood-tint at bake time
with `readAccent()`, which `tiers.ts` already provides.

### F3. The favourite heart disappears the moment you point at it

**Steps.** 1440, dark, `/performers?perPage=40`. Move a REAL pointer
(`Input.dispatchMouseEvent`) to the heart of card 1, measured at (254, 179),
inside the 48px `.refract-grid-fav` box at (230, 155).

**What happened.** Same 48x48 heart box, three states:

| pointer | mean abs diff vs rest | heart box mean luminance | p99 |
|---|---|---|---|
| nothing hovered | - | 33.1 | 33.1 |
| over the card body | **26.03** | 59.3 | 166.1 |
| over the heart itself | **0.00** | 33.1 | 33.1 |

A flat box is an empty box. On the DOM card
`getComputedStyle(.favorite-button).opacity` is `1` in both hover cases.

**Why.** In `grid/src/grid.ts` the fav button is a SIBLING of the hit anchor,
painted over it. Moving onto the button fires `pointerleave` on the anchor,
which calls `handle.setHover(false)`, and `renderer.ts` draws the heart on card
hover. The click still lands (verified: `aria-pressed` false to true,
`aria-label` "Add ..." to "Remove ...", one mutation swallowed by the guard,
server unchanged), but the user is aiming at nothing.

**Rule.** 6.6 and P6: a control has to be visible while it is being used.

**Fix: build.**

### F4. The card does not respond to hover at all

**Steps.** As F3, pointer over the card body, both builds, 1440 dark.

| region | canvas, rest to hover | DOM, rest to hover |
|---|---|---|
| left rim | **0.00** | 10.24 |
| top rim | **0.00** | 48.46 |
| card minus the heart box | **0.01** | 7.47 |

The DOM card also grows 273.19 to 285.84 wide and lifts from y 142.14 to
132.65. The canvas card does nothing: the heart appearing is the entire hover
response.

**Rule.** 6.1: "Hover does three things and only three: lift 2px, warm the rim,
tilt if enabled." Also the practical consequence, that nothing on the canvas
says a card is a link.

**Fix: build.** Recorded as out of scope by the grid-fixes lane; it is in scope
for a review of the shipped surface.

### F5. The front-pill slot list is ignored, silently

**Steps.** Seed `refract.pcPills = height,career,tags,galleries` (a legal value
of the card customiser's own control: six slots from a twelve-item catalogue),
cold load `/performers?sortby=rating&sortdir=desc&perPage=40` at 1440 dark,
both builds.

**What happened.**

| | strip drawn |
|---|---|
| DOM card | `HEIGHT 162 cm` `CAREER 2 yrs` `TAGS 10` `GALLERIES -` |
| canvas card | `RATING 5` `AGE 30` `O COUNT -` `SCENES 15` |

Nothing is logged, nothing falls back, and the setting has no body class for
the grid's own reader to notice.

**Rule.** This is `HIDDEN_INVENTORY` G6 ("the performer page's card ignored the
front-pill slot list entirely", fixed `65679bc`) reappearing on a new surface,
and it takes G13's four restored counts (Groups, Images, Galleries, Tags) with
it. 6.1's law about one reader per question: `refract.pcPills` now has two
readers that disagree.

**Fix: build.** Either honour the slot list, or add "a non-default front-pill
list" to `unsupportedReason` so the page falls back and says why. The second is
one line and closes the silence.

### F6. The disambiguation is gone from the name banner

**Steps.** `/performers?sortby=rating&sortdir=desc&perPage=250`, scrolled to
y=2900, 1440 dark. `Mia Stark` and `Skye Blue` on that screen carry one.

**What happened.** The DOM banner reads "Mia Stark hotlovers420"; the canvas
reads "Mia Stark". `PlateSubject` in `grid/src/plate.ts` has `name` and no
`disambiguation`, and the hit anchor's `aria-label` is `p.name` too, so the
accessible name loses it as well.

**Rule.** `HIDDEN_INVENTORY` G15, fixed in `refract.js` on 2026-09-06
(`b9af82d`) with the reasoning spelled out in the source: "two performers with
the same name are otherwise the same card." Stash's own query supplies the
field; the DOM card reads it off the same prop data.

**Fix: build.**

### F7. The country caption and the Scenes pill stop being links

**Steps.** Read the DOM card's anchors, 1440 dark, `/performers?perPage=40`.

Measured on the DOM card:

- `.stash-perf-country` is `<a href="/performers?c=(country EQUALS US)&sortby=name">`
- `.stash-perf-scenes` is `<a href="/scenes?c=(performers INCLUDES_ALL {id})&sortby=date">`

On the canvas both are painted pixels inside the card's own anchor, so a click
on either goes to the performer page.

**Rule.** P6, and `HIDDEN_INVENTORY` G14 specifically ("the country flag on a
performer card, which is a link to everyone else from that country ... browsing
by country from the grid"), restored `b9af82d` the same day this candidate was
cut.

**Fix: build.** Two more absolutely positioned hit rects, exactly the shape the
favourite button already is.

### F8. There is no way to start a selection with the mouse

**Steps.** 1440 dark, `/performers?perPage=40`, real pointer over a card.

| | `.card-check` | `input[type=checkbox]` | visible on hover |
|---|---|---|---|
| DOM grid | **40** | 40 | opacity 1, 18.37px wide |
| WebGL grid | **0** | 0 | nothing to show |

The hit layer contains exactly two element types, `a.refract-grid-hit` and
`button.refract-grid-fav`. The only ways in are "Select All" and "Invert
Selection" in the toolbar's ellipsis menu, or Space on a keyboard-focused card.

**Rule.** 6.19 describes the card checkbox as the surface's affordance; P6 says
losing a control is not a legitimate redesign.

**Everything after the first selection is correct**, which is worth saying
plainly: Select All marks all 20 mounted cards and Stash's toolbar reads 40, a
plain click deselects one, a shift-click reselects the range, Invert Selection
clears to 0, and the drawn state (accent tick top-left, accent rim) reads well.

**Fix: build.**

### F9. Reduced motion removes the only favourite indicator

**Steps.** `PROBE_MEDIA=reduce`, 1440 dark, rating sort. The signature confirms
the mode reached the grid (`t-ms-----`).

**What happened.** The canvas draws no heart particles at all. The DOM card
still draws them. In playing-card mode `16_playing_card.css` hides the heart
icon itself at rest with `!important` and the particles ARE the favourite
indicator, which is the grid-fixes lane's own measured finding (its fix 1). So
under reduced motion a canvas card gives no signal that a performer is
favourited, at rest or otherwise.

**Rule.** P5 permits an effect to disappear. This is information, not an
effect. 6.22 rule 2's spirit applies: the states have to stay
distinguishable.

**Fix: design ruling first** (a static heart layer, or keep the emblem visible
at rest when motion is reduced), then build.

### F10. A partial row is left-aligned where Stash centres it

**Steps.** 1440 dark. Search a term with fewer results than a full row.

| results | canvas card x | DOM card x |
|---|---|---|
| 1 (`alehia`) | **17** | **583.4** |
| 3 (`aika`) | 17, 300.2, 583.4 | 300.2, 583.4, 866.6 |
| 9 (`abella`), second row | 17, 300.2, 583.4, 866.6 | 158.6, 441.8, 725.0, 1008.2 |

`computeLayout` centres the full column set once; Stash's flex row has
`justify-content: center` and centres every line, so the last row of any page
whose count is not a multiple of the column count sits in the wrong place, and
a single search result sits 566px left of where it belongs.

**Fix: build.**

### F11. Legendary loses its second and third colour; Perfect loses its hue-cycling text

**Steps.** Rating sort, 1440 dark, `PROBE_MEDIA=reduce` so both builds hold
still. Aligned crops of the same card's ribbon.

- **Legendary.** The DOM ribbon is a pink to blue to purple gradient sash, the
  "dual-colour neon tube" section 4 names. The canvas draws a flat
  `244,114,182` sash.
- **Perfect.** The DOM ribbon is a rainbow gradient with hue-cycling letters.
  The canvas draws a plain white sash with grey letters.

`grid/src/tiers.ts` already carries `color2`, `color3` and `rainbow`; the
ribbon does not use them.

Not a contrast regression: measured ink against sash, the canvas Perfect ribbon
is **2.22:1** and the DOM's own is **1.58:1**. The DOM's ribbon is the less
legible of the two. It is a fidelity gap against section 4, not a legibility
one, and the theme's own Perfect ribbon is worth a separate look.

**Fix: build.**

### F12. A tiered card's pills are a dark fill where the DOM's are a light glass

**Steps.** Rating sort, 1440 dark, reduced motion, aligned crops of the same
Legendary card's bottom 12%.

| | pill interior (median luminance) | image between the pills |
|---|---|---|
| canvas | **67** | 73 |
| DOM | **158** | 134 |

The DOM pill is LIGHTER than what is behind it; the canvas pill is darker. The
same effect covers the whole card: the DOM's tiered card carries a bright tier
wash over the image and the pill strip, and the canvas's does not.

The canvas is more legible for it, which is why this is a ruling and not an
obvious bug, but it is a visibly different card, and 6.7 makes the pill a glass
fill.

**Fix: design ruling first.**

### F13. The country flag is a rectangle, not the theme's round chip

Country mode Flag, 1440 dark, both builds. The DOM draws `.refract-flag-chip`,
a circular chip with a rim; the canvas draws a plain rectangular flag bitmap
read off the live `fi fi-xx` background.

**Fix: build.**

### F14. The focus ring the grid's own stylesheet asks for is not the one that ships

`grid/src/style.css` asks for `outline: 2px solid rgba(255,255,255,0.85)` on
`.refract-grid-hit:focus-visible` and `rgba(255,120,150,0.9)` on
`.refract-grid-fav:focus-visible`. Measured live with real Tab presses, the
focused hit reports `outline-width: 2px, outline-color: rgb(192,132,252)`,
which is the accent, so a refract global rule is winning and the shipped ring
is right. It is right by accident: the sheet's own values are a fixed white and
a fixed pink, and P2 says nothing may depend on a hue. `refract-grid.css` loads
last in `refract.yml`, so which rule wins is not obvious from source order
either.

**Fix: build** (use the house ring from 6.6, or the accent token).

### F15. Ascension's rank badge and Ascended score are not drawn

Documented in the build log, logged to the console on every mount ("not drawn
yet: Ascension's rank badge and score"), and visible on this machine on most
cards as a flame plus a number bottom-right of the DOM card. Listed for
completeness, not re-flagged: the reasoning in the build log (7.3, a
third-party element) holds, and the log line means the gap is never silent.

The card back and its flip tab are equally absent and equally documented. Both
are the reason the setting is opt-in.

---

## 3. What passed

The fix lane does not need to re-verify any of this.

**Geometry.** Card width and position match the DOM to a hundredth of a pixel
at every width and zoom measured: 1440 (273.19), 968 (226), 807 (251), 600
(276.09), 390 (171.09), and zoom 0/1/2/3 (226 / 273.19 / 344 / 344), including
the x of the first two cards in each row. `document.scrollHeight` matches at
1440 (3607 against 3606). Where it does not match at 390 the canvas is the
correct one: the DOM's container is short because its lazily loaded card images
have no intrinsic height yet, the trap the owned-grid build log already
records.

**Stash's controls.** The zoom slider driven 1 to 0 to 1 to 2 to 3 to 0, the
sort field, the sort-direction toggle, the pager's next button (`?p=2`, first
card `1cunningkitten` to `La Sirena 69`, no remount), the search box as an
in-session filter change (`abella`, 9 results, root height 3350 to 838, cleared
back to 3350), and a cold tag filter (`tags INCLUDES_ALL Big Tits`, 228
performers). No errors in any of them.

**Selection.** Select All, click to deselect one, shift-click a range, Invert
Selection, and Stash's own toolbar count (40) all correct. Selection is Stash's
state throughout; the canvas only draws it.

**Keyboard.** Tab reaches the grid and walks hit, favourite, hit, favourite in
grid order. Virtualisation does not break it: the browser's scroll-into-view
advances the virtualiser, so 110 Tab presses walked 35 cards and scrolled the
page to y 2064. DOM order stays monotonic after a full scroll to the end and
back (0 inversions of 20).

**Navigation.** Click through the router to a performer page and browser Back:
the canvas grid returns to **y 2400 of 2400**. The DOM grid returns to **1376**.
The WebGL grid is better here, and it is better because it sets its own height
before the first paint.

**Modes.** Reduced motion honoured (signature gains `m`). Lite honoured
(signature gains `l`, glow textures 6 to 0, cards still readable). Light mode
falls back with `falling back to the DOM grid: light mode` logged. Classic
performer card falls back with its own reason logged. Both gates flip live with
no reload, no React error and no leaked diagnostics object.

**Sparse entities.** An empty pill is a dash on every pill the DOM treats that
way (AIKA, id 455: `RATING -`, `AGE 36`, `O COUNT -`, `SCENES -`). A performer
with nothing at all (Alehia, id 775) gets no stat strip, matching `refract.js`'s
`anyStat`. The grid-fixes lane's open question about the four-pill strip is
already resolved in the shipped build.

**Stability.** Five cold loads returned identical diagnostics (20 hits, 1
canvas, 1 root, cardW 273.2, cols 5, totalH 3350, live 20, thumbs 20, glow 6,
signature `t--s-----`, 573 document nodes, scrollHeight 3607). Five
navigate-away-and-back rounds left exactly one canvas, one root, one wrap and
577 document nodes every time. Flipping the switch four times mid-session
alternated 573 and 3578 nodes with no orphan and no hook error, which is the
`GridSwitch` design working. All nine preview switches on at once, across the
list, a performer page and back, produced no error.

**Resize mid-page.** 1440 to 968, 807, 600 and 390 each relayout correctly
(flex to grid at 600 and below), card sizes matching the DOM at every stop, no
error.

**The favourite path.** Optimistic update correct, `aria-pressed` and
`aria-label` both flip, and the mutation was caught by the write guard. Server
unchanged.

**Canvas text quality.** Measured on an untiered card's name band at 1440, so
neither side is scaled by a tier animation: midtone fraction 0.649 (canvas)
against 0.607 (DOM), mean horizontal gradient 10.50 against 10.97, 99th
percentile 116.7 against 103.9. The canvas is if anything marginally the
sharper of the two. At 390 the canvas's small pill VALUES read harder and more
aliased than the DOM's smooth text, while the canvas's pill LABELS are legible
where the DOM's are not. The one difference worth naming is colour, not
sharpness: the canvas bakes its glow into the glyph, so an untiered card's name
reads faintly purple where the DOM's reads white.

**No console errors** in any run in this review.

---

## 4. What I could not exercise, and why

- **The card customiser's element roster in Settings.** I reached
  `.refract-interface-section` and its controls, but the roster chips do not
  carry matchable labels ("Stat pills", "Tier ribbon"), and what I could click
  changed no key. I verified the same settings two other ways instead: seeding
  `refract.pcHideName`, `refract.pcCountryMode`, `refract.pcHideStats` and
  `refract.pcHideTier` on a cold load (correct body classes, correct signature
  `t--sfN-ST`, correct drawing in both builds), and flipping those body classes
  live on the list, which re-baked the canvas within 900ms every time. The
  customiser writes those classes, so the path is covered end to end except for
  the chips themselves.
- **The favourite filter as a filter.** My `c=` criterion encoding produced a
  chip reading "Favorite is" with no value and returned all 1,261 performers,
  which is my URL and not the grid. Filter changes are still covered: the tag
  filter went through cold and the search filter was exercised in-session.
- **GPU memory.** No JS API exists for it and the harness drives Chrome through
  CDP without a tracing session. The canvas build deliberately holds six glow
  textures plus a card-sized texture per visible card, so this is the one cost
  nobody has measured.
- **Find-in-page.** The hit anchor carries the performer's name as
  `font-size: 0; color: transparent` text and only the roughly 20 mounted cards
  exist at all, so Ctrl+F almost certainly cannot locate a performer on the page
  the way it can on the DOM grid. I had no harness path to Chrome's find, so
  this is an observation, not a measurement.
- **`prefers-reduced-transparency`.** Not exercised this run.
- **Light mode on the canvas.** It falls back by design, so there is nothing
  there to review.
