# Owned pages ledger (open items after review rounds 1 and 2)

Items the fix lanes handed back rather than fixed, and what waits on a
ruling. Each row says who raised it and what closes it. Rows are removed
when closed, not struck through.

## Build follow-ups

- **The studio page's scope control wants the tag page's
  `data-refract-other-scope` marker.** Closing T6 gave the tag strip an
  exception in `18_entity_pages`' zero-count hide: a destination that is
  empty at this scope and not at the other one is never hidden, marked by
  the owned tag page because only it knows both counts. The studio page
  is the other owned page with a scope control and has the same shape of
  hole; it was not measured by this lane, and the CSS branch is scoped to
  `.tag-tabs` so nothing changes there until someone does. Raised by the
  taggroup-fixes-2 lane.
- **The reveal control's hover is a no-op in `pages/` and
  `pages-studio/`.** `.refract-pr-more` and `.refract-sr-kin-more` both
  read `color: var(--accent-bright)` on hover, and in dark mode
  `--accent-ink` IS `--accent-bright`, so the ink does not move; in light
  mode `--accent-ink` is `--accent` and the hover takes the control to
  `--accent-bright`, which 14_light's own note measures at 1.39 to 2.51:1
  on a pale plate. The tag and group pages took the house glaze
  (`--accent-tint` under an unchanged `--accent-ink`) in this pass; the
  other two are their lanes'. Raised by the taggroup-fixes-2 lane.
- **One veil token for the four bands.** `--refract-eh-veil`
  (18_entity_pages), `--refract-sr-veil-rgb` (pages-studio),
  `--refract-tr-veil-rgb` (pages-tag) and now `--refract-gr-veil-rgb`
  (pages-group) are the same two values and the same three stops declared
  four times. Each is correct on its own (a film over a picture is not a
  mode ground, 3.1 rule 4, so it cannot be retinted), and one token in
  `01_tokens.css` would say it once. Foundations lane's file. Raised by
  the taggroup-fixes-2 lane.
- **The owned pages disagree about how a hand-over ends.** Three
  surfaces in one release, three contracts. The tag and group pages
  return from edit on `.detail-header.edit` leaving
  (`useReturnFromEdit`) and from their More actions door on Escape
  (`useEscapeToReturn`). The performer page now returns from edit on the
  same signal, from the same file copied byte-for-byte
  (`pages/src/useHandBack.ts`, performer-fixes-2), but returns from More
  actions on an explicit control plus the next navigation rather than on
  Escape. The scene and studio pages take neither yet. Closes when one
  contract is chosen and one module holds it: three verbatim copies of
  the same file is the shape that asks for a shared module, and the
  fourth copy is the moment to write it. Raised by the review2-performer
  reviewer.
- **Two tokens for the foundations**: a `--danger-tint` (the danger glaze
  on the tag and group action rows is still two literals) and an ink
  counterpart to `--scrim-rgb`, which bible 3.2 describes but does not
  define (the group page's scene number writes the literal with the
  reason beside it). Raised by the taggroup-fixes lane. **The studio
  page's Delete adds more of the same literal**: review2-studio counted
  two `rgba(var(--danger-rgb), 0.14)` glazes in
  `pages-studio/src/styles/cascade.css`, and studio-fixes-2 added the
  light hover arm that recipe was missing, so the file now writes four
  glaze literals (0.14 dark, 0.14 light, 0.24 dark hover, 0.24 light
  hover) plus a 0.4 rim. A `--danger-tint` and a hover step would take
  all four. Nothing was invented to avoid the token; the numbers are the
  ones already in the file.
- **The owned pages disagree on the weight of a text disclosure.** The
  studio page's More/Less and network disclosure are `--fs-sm` at 500
  (studio-fixes-2, because `--fs-sm` at 500 is also the house chip and
  two weights at one size was the review's finding); the group page's
  `.refract-gr-more` is `--fs-sm` at 600. One of the two is wrong and it
  is the same question as the alias chip's weight, which review2-studio
  asked be settled once across the owned pages rather than per band.
  Neither is a defect on its own surface.
- **Performer page card shows one dash per empty stat** beside the ones
  that have values. Measured on 513, whose strip reads
  `RATING - AGE - O COUNT - SCENES 124`: three dashes and one real
  count. On 775, where every stat is empty, the strip is not drawn at
  all, so "four dashes" was never the case. Should show nothing or a
  single line in place of each dash. Corrected by the review2-performer
  reviewer.
- **Rig additions from the reviewers** (PROBE_HOVER, PROBE_MEDIA,
  autoplay, `Storage.prototype` seeding, the two-dev-plugin recipe) to
  fold into `tools/measure/` so the next round does not rediscover them.
  studio-fixes-2 wrote PROBE_HOVER into a private copy again, which is
  the fourth time those twenty lines have been written; the action row's
  hover state could not be measured without it.
- **Entity grid thumbnails are softer than the DOM's** (sharpness **0.79
  to 1.01** of the DOM's on tag, gallery and image cards after baking at
  2x; the remainder is GPU minification). The only thing that closes it
  is a Catmull-Rom resample at about 62ms per thumbnail. Reported, not
  shipped. Raised by the entitygrids-fixes lane; re-measured over 24
  covers on page one of `/tags`, `/images` and `/galleries` at 1440 by
  entitygrids-fixes-3, which names them: the floor is **`/tags/381` at
  0.790** and **`/tags/376` at 0.795**, with the rest of `/tags` 0.847 to
  0.880, `/galleries` 0.870 to 0.921 and `/images` 0.932 to 1.009. Tag
  covers are worst because a 217.19 x 130.31 box is the largest downscale
  of the three. Five of the 24 read 1.000 to 1.001 and are not evidence
  either way: four are flat generated or placeholder covers with nothing
  for a resample to lose and one is an upscale. The metric is the one the
  row was set with, mean absolute first difference over both axes inside
  the picture box; review round 3 read 0.902 as its worst because it used
  mean gradient magnitude instead, which is why the row now says which
  metric and which cover.
- **Hover popovers behind a card's counts** are absent on every canvas
  grid (performers, scenes, the five entity types). Listed in the
  settings copy and the console; a build item for a later round. The
  chips do carry their label, but as a native `title` tooltip: the words
  arrive after the platform's delay in an unstyled OS bubble where
  Stash's arrive at once in the themed bootstrap popover 6.8 re-pegs.
  **The keyboard half of this is CLOSED on the entity grids**
  (entitygrids-fixes-3, R5): a chip with no destination was a `<span>`
  outside the tab order and is a `<button>` with `tabIndex` 0 in it,
  ringed on focus, and it toggles the card while a selection is running.
  Reachable targets on a six-card `/studios?q=vixen` at 1440 go 28 to 30
  against the DOM's 46, the remaining difference being the canvas
  collapsing the header and title into one hit and the O counter's two
  buttons into one target. `grid/` and `grid-scenes/` have not been
  checked for the same span.
- **CLOSED (entitygrids-fixes-2): gallery and group rating banners.**
  Measured on the clean fixture on mini with one rated gallery and one
  rated group, and drawn: 3.60 and 6.59 mean absolute difference against
  the DOM's own badge. **The theme defect it found is also CLOSED
  (theme-polish-2)**: six selectors added to the position rule in
  `03_cards.css` take the gallery and group badge from `left: -48px`,
  `rotate(-36deg)` and 0.396 / 0.347 of it on screen to `6.3px / 6.3px`,
  no rotation, 56 x 56, fully visible, which is the rated studio card's
  reading exactly. Measured on the fixture at 1440 and 390 in both
  modes; scene and studio cards unchanged in the same runs.
- **The performer grid canvas is the viewport's height**, so tier halos
  are clipped above its first row the way the scene grid's were (fixed
  there with a 60px vertical bleed, scenegrid-fixes F4). Measured at a
  1440 by 1000 viewport with all three switches on: performer grid
  1494 by **1000**, no bleed at either end. Mirror the bleed. Raised by
  the scenegrid-fixes lane, split and re-measured by scenegrid-fixes-2.
- **The entity grids' 40px bleed is enough for what those five cards
  draw.** Measured independently by the review2 lane: the band above row
  one matches the DOM to 0.19 grey levels, max 2, and the wrapper tracks
  scroll rather than sitting at a fixed offset. No tier selector in
  `03_cards.css` reaches a studio, tag, group, gallery or image card, so
  there is no halo to clear. Raised by the entitygrids-fixes-2 lane.
- **The stripped O counter is drawn in `--accent-bright`, which is
  3.92:1 on the light card.** `08_misc_mid.css` takes the pill off
  `.count-button.increment-only` on studio, group, movie, performer and
  scene cards and pins both halves to `--accent-bright`; measured on the
  live studio card that is rgb(168,85,247) against a 254 ground, under
  the 4.5 a count owes as the sole carrier of its information. The two
  plain chips either side of it are `--accent-ink` (rgb(81,28,129)), the
  shade F2(b) moved them to for exactly this reason, so the row is also
  three chips in two colours. entitygrids-fixes-3 made the canvas draw
  what the theme draws rather than diverge from it; whether the theme
  should draw `--accent-ink` here is a question for whoever next opens
  `08_misc_mid.css`, and it reaches the performer and scene cards too.
  Rule 3.1 five. Raised by entitygrids-fixes-3.
- **The entity grid's chip glyphs are the theme's own, not Stash's**, and
  that is now deliberate: `refractifyCardPopoverIcons` in refract.js
  rewrites eight of the ten count-row icons in place with the navbar
  glyphs, so the canvas draws those eight and FontAwesome only for the
  two the theme leaves alone. If that swap is ever removed, `icons.ts`
  has to follow it. Raised by the entitygrids-fixes-2 lane.
- **Canvas shadows are DEVICE pixels, not user units.** Chrome does not
  apply the transform to `shadowBlur` or the shadow offsets, so every
  shadow baked on a 2x context is half the size it asks for. Fixed in
  `grid-entities/plate.ts`; `grid/` and `grid-scenes/` bake the same way
  and have not been checked. Raised by the entitygrids-fixes-2 lane.
- **CLOSED (theme-polish-2): a gallery or image card's studio overlay
  flipped its ink with the mode.** The 3.1 rule 4 carve-out in
  `04_filters.css` named `.scene-card`, and Stash renders one
  `StudioOverlay` from three call sites, all through `GridCard`; it is
  now scoped to `.grid-card`, which names all three. Pinning the ink
  alone was a regression, so the rule also takes an opaque ink and a
  four-layer halo: over 22 covers on `/studios/1026/galleries` and
  `/studios/1026/images` in both modes, the glyph box's 95th-to-5th
  luminance spread had a floor of 1.60 (a black ink dies on a dark
  cover, a white one on a pale cover, so half the library was
  unreadable in each mode and a different half in each), white ink with
  Stash's `0 0 3px` shadow took it to 2.53, and the shipped recipe takes
  it to 4.70 with dark and light reading alike to within 0.2. This
  changes the SCENE card's overlay too, which shared the rule and the
  same floor. Raised by the entitygrids-fixes-2 lane. **The canvas half
  is CLOSED too** (entitygrids-fixes-3, R1): `plate.ts` was still drawing
  the old flipping token and Stash's single 3px shadow, so in light on a
  dark cover it painted a black label with no halo. Over sixteen covers
  in both modes the canvas's spread floor moves 1.59 to 5.14 against the
  DOM's 4.83, and image cover 0 reads 84.17 dark and 84.88 light where it
  read 80.86 and 37.01, against the DOM's 84.91 and 85.87. Two things
  about drawing it are worth carrying to the other grids: a `text-shadow`
  list is independent casts from the original glyph and NOT a chain, and
  `opacity` on the container is a GROUP alpha, so four passes each at
  0.75 stack to 0.988 of black at the glyph core and the passes have to
  go into their own bitmap.
- **CLOSED (entitygrids-fixes-3): the entity grid's hover glow was one
  blur where the CSS is three accent shadows with spread.** The bake was
  a bitmap exactly the size of the card, so every pixel of glow fell
  outside it and was discarded, which is why the gutter read the resting
  14 whatever the blur was set to and why correcting the blur's units
  measured worse. Padded by 108 now, each layer cast from its own rounded
  rect inflated by its spread, and cut back to outside the border box.
  The order is the part worth carrying: a box-shadow list paints back to
  front, so `var(--shadow-2xl)`, written FIRST in `.grid-card:hover`,
  lands ON TOP of the accent layers. Split in two with a probe stylesheet
  on `/studios?perPage=250` at 1440 dark with a real pointer, greys just
  outside the hovered card's right edge: the accent half alone 42.02 /
  35.66 / 34.91 / 34.44, the neutral half alone 11.42, the four together
  30.84 / 26.48 / 26.17 / 25.78. Canvas 14.05 / 14.29 / 14.08 / 14.38
  before and 30.38 / 25.60 / 25.36 / 25.55 after. **Two residuals stay
  open**, both measured: `--shadow-2xl` is ADDED rather than swapped,
  because the frame is one texture shared by every card in the grid,
  which costs 0.01 grey levels in dark and 5 in light (canvas 192.06
  against the DOM's 197.39); and `grid/` and `grid-scenes/` bake their
  hover the same way and have not been checked. Raised by the
  entitygrids-fixes-2 lane.
- **A canvas card whose screen x is a fraction has a softer rim than the
  DOM's.** Chrome snaps a border box to the device grid when it paints
  it; a texture at a fractional sprite position cannot, so the 1px rim
  spreads over two columns. entitygrids-fixes-3 closed the half that was
  the frame bake's own (the bitmap is rounded to whole device pixels and
  the sprite was sized by the nominal box, stretching the texture by that
  remainder: 0.17px at the right edge and nothing at the left, which is
  why the review saw an asymmetry), and cards near an integer now match
  the DOM: card 1's right rim 230.88 to 222.85 against 222.26, card 2's
  237.00 to 222.97 against 222.38, on `/studios?perPage=250` at 1440
  light. Cards 3 and 4, at 583.41 and 866.59, still read 228.91 / 243.57
  and 233.81 / 231.50 against the DOM's 224.21 / 251.63 and 237.43 /
  223.79. Closing it means rounding each card's screen position, which is
  the card's real x, and the vertical half would be per-frame work during
  scroll. `grid/` and `grid-scenes/` draw the same way. Raised by
  entitygrids-fixes-3.
- **The scene grid's duration and count pills lack the DOM's backdrop
  blur.** DEFERRED, twice over: the fix needs the plate baked against the
  cover rather than beside it, which is a phase and not a fix. Corroborated
  rather than re-litigated in review round 2: across 20 cards the drawn
  pill interior correlates with the cover behind it at 0.88 on the canvas
  and 0.89 on the DOM, so the transparency is there in both, and the canvas
  pill's mean sits 4.4 luminance units below the DOM's. Raised by
  review-scenegrid F12, carried by scenegrid-fixes and scenegrid-fixes-2.
- **The scene grid snaps its hover fades where the DOM transitions them.**
  The rating banner and the tier ribbon go to alpha 0 instantly on the
  canvas (scenegrid-fixes-2 N2) where the DOM eases them over 0.5s and
  `--dur-move`. Deliberate: every other hover response on the canvas card
  already snaps (the 2px lift, the warmed rim, the checkbox appearing), and
  an eased alpha is one more thing lite mode would have to stop. Revisit
  if the card's hover gets a motion pass. Raised by scenegrid-fixes-2.
- **Performer grid drops the favourite vignette under reduced motion**
  where `03_cards.css` keeps it static (grid-fixes-2 shows the heart at
  rest instead; the two now say the same thing differently). Decide one
  answer. Raised by the scenegrid-fixes lane.

## Inherited from Stash

Drift Refract did not introduce and does not currently own, kept here because
a reviewer finds it on a Refract surface and needs to know it was seen. These
rows are drafted for DESIGN_SYSTEM section 9, which is the drift ledger
proper; that file belongs to the foundations lane, so the row waits here for
it rather than being written into someone else's file.

- **The settings switch's touch target is 42 to 43 by 25 to 26** (2026-09-07).
  Hit-tested with `elementFromPoint` at every pixel around the control, on a
  live row and an inert one, at 1440 and at 390, before and after
  settings-fixes-2's alignment change: 43 x 25, 43 x 26, 42 x 26 and 42 x 25
  across the twelve readings, the 1px spread being subpixel rounding of a
  2.95rem by 1.72rem track. The 44px floor is missed on the short axis at
  every one of them. This is Bootstrap's `custom-switch` as Stash ships it, shared with
  every Stash setting on the page, and the `::before` that paints the track
  is what receives the click (the input is `position: absolute; opacity: 0;
  z-index: -1` and is never hit). Growing it is a change to every switch in
  Stash's own settings, not to Refract's rows, which is why round 1 ruled it
  a ledger row rather than a lane's backlog. Raised by the review-settings
  round 1 review, re-measured by review2-settings (N6), filed by
  settings-fixes-2. Revisit when the switch recipe in `08_misc_mid.css` is
  next opened. Rule 6.11.
- **The Previews drawer's 2 per cent white fill is inert in light mode**
  (2026-09-07). `.refract-suggestion-box { background: rgba(255,255,255,0.02) }`
  measures the same value in both modes, so in light the drawer is delineated
  by its border alone (the border is `var(--glass-border)` and does flip, so
  the drawer is still legible as a drawer). This is one instance of section
  9's "Light fill overrides" row, which says the 26 hand-rolled light fills
  retire surface by surface in measured windows; the two new drawers are now
  two of those surfaces. Raised by review2-settings, filed by
  settings-fixes-2. Rule 3.2.

- **CLOSED (theme-polish-2): the theme's own home carousel navigated on
  a mouse drag.** Two causes, and the second is the one the symptom
  hides. Nothing prevented the native HTML5 link drag, so the gesture
  was a link drag and the release was an ordinary click; and slick's own
  swipe is page-quantised, so with Stash's `slidesToScroll: 3` at 1440 a
  360px drag reached `swipeEnd` past `minSwipe` and still called
  `slideHandler(0)`, because `checkNavigable` snaps a one-slide swipe
  back to 0. The row rubber-banded and the release opened a card, and
  not the one that was pressed (`/scenes/199138` pressed,
  `/scenes/199123` opened). `initSlickDragToScroll` in refract.js now
  keeps the moves from reaching slick, swallows the click a drag ends
  with, and advances one page through the same arrow the wheel handler
  uses. The fault is width-dependent: at 390 Stash sets
  `slidesToScroll: 1` and the drag already worked, which is why it
  survived so long.
- **Reduced-motion favourite mark on canvas cards**: both canvas surfaces
  (performer grid, home rows) show the heart at rest for a favourite under
  reduced motion; the DOM card keeps a static vignette. Ruling: the heart
  at rest is the house answer for canvas; the DOM card is unchanged.
- **`__refractFrontGates().config.ascension` reads false** while the mount
  log correctly names Ascension (front-fixes fixed the log, not the
  read-out). Raised by the front-fixes-2 lane.

- **`stash-perf-empty` has no CSS rule.** refract.js adds the class to an
  empty stat pill and its comment says CSS dims it; nothing in `css/`
  matches it, so the DOM card draws an empty pill at full strength (its
  star peaks at 244, the same as a filled pill's) and the canvas grids now
  match that. Decide: add the dimming rule the comment promises (both the
  DOM card and the canvases follow), or drop the class and the comment.
  Raised by the grid-fixes-3 lane.

## Environment notes (not Refract's, so a reviewer does not re-find them)

- **A 0 x 0 focus stop inside Stash's `GridCard`.** On the owned
  performer page, tab stop 20 on performer 265 lands on a zero-sized
  anchor inside the header card. The anchor is Stash's own `GridCard`
  markup, so every surface that renders a card carries it, the grids
  included. Raised in review round 1 and re-measured in round 2; not
  Refract's to fix in the theme.

- **`stashUserscriptLibrary7dJx1qPFork` throws twice on every scene route**
  (`data.data.findScene.performers is not iterable`, its line 898): its
  fetch hook iterates performers on any response carrying `findScene`, and
  a plugin on this Stash queries a scene without them. Present with the
  owned scene switch off and on. Refract's own transport is XHR and is not
  the sender (refract-cards and stashScribe both query `findScene` over
  fetch and are the candidates).
- **`ScenePlayer-*.js` throws once on a scene-page-then-back round trip**
  (`Cannot read properties of null (reading 'querySelector')`,
  `assets/ScenePlayer-2nlSzi3Q.js:25`). It is Stash's own bundle, not
  Refract's: measured on `/scenes?perPage=250`, a real click into scene 202
  and `history.back()`, with the WebGL scene grid OFF and with it ON, and
  both runs end with exactly the same three errors, the other two being the
  userscript-library pair above. Raised by review2-scenegrid, confirmed by
  scenegrid-fixes-2.
- **`stash-tv` writes `ConfigurePlugin` app-state on every page load**; the
  write guard swallows it, which is the "swallowed: 1" every smoke run
  reports.
- **Six lanes' dev plugins are live on this Stash** and load beside the theme
  on every probe run: `refract-studio-dev`, `aaa-refract-studio-dev-css`,
  `refract-scenefix2-dev`, `refract-zz-ff2-dev`, `refract-perffix2-dev`,
  `refract-gridfix3-dev`. None of their stylesheets matches
  `#refract-settings-section`, checked by grep, so the settings panel is
  measurable with them present. One of them is NOT inert:
  `refract-studio-dev/dev-seed.js` sets `refract.ownStudioPage = "1"` when the
  key is unset, so every browser that loads this Stash has the owned studio
  page on and every settings write carries that key. Nothing reached the
  server (53 `refract.*` keys, no `own*` or `webgl*` key, read before and
  after this lane's runs) because the guard swallows the write, but a real
  browser here would send it. The overseer should remove the dev plugins at
  release. Found by settings-fixes-2, 2026-09-07.

