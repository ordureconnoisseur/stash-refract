# Owned pages ledger

What the fix lanes handed back rather than fixed, what waits on a ruling, and
what is closed. Each row says who raised it, the latest measured numbers, and
what closes it. Rows move to Closed rather than being struck through.

Current as of review round 4 and the round-4 fix lanes (studio-fixes-4,
performer-fixes-4, grid-fixes-5, entitygrids-fixes-4, front-fixes-4,
taggroup-fixes-4, scenegrid-fixes-4, scene-fixes-3, scene-fixes-4, polish-4).
Where two lanes measured the same thing and disagree, the row carries the
later lane's number and says so.

## Rulings needed

Nobody may take these unilaterally. Each names the file the answer lands in.

- **One veil token for the four bands.** `--refract-eh-veil`
  (`18_entity_pages.css`), `--refract-sr-veil-rgb` (`pages-studio`),
  `--refract-tr-veil-rgb` (`pages-tag`) and `--refract-gr-veil-rgb`
  (`pages-group`) are the same two values and the same three stops declared
  four times. Each is correct on its own (a film over a picture is not a mode
  ground, 3.1 rule 4, so it cannot be retinted), and one token in
  `01_tokens.css` would say it once. Foundations lane's file. Raised by the
  taggroup-fixes-2 lane, still four declarations in four files at
  `docs/briefs/review4-studio/REVIEW.md` section 6. The two round-4 reviews
  disagree on the count: `docs/briefs/review4-performer/REVIEW.md` reads it as
  five, counting `.refract-pr-veil`'s two literal `rgba(10,10,10,...)` stops
  plus a third in `responsive.css` for light. review4-studio is the later of
  the two by about ten minutes and carries the smaller count; the performer
  review's is the more complete reading because it includes the literals.
- **A `--danger-tint` and an ink counterpart to `--scrim-rgb`.** The danger
  glaze on the owned action rows is still literals, and bible 3.2 describes a
  scrim ink without defining it (the group page's scene number writes the
  literal with the reason beside it). The count is THIRTEEN, re-counted in the
  source by taggroup-fixes-3: `rgba(var(--danger-rgb), ...)` appears five times
  in `pages-studio/src/styles/cascade.css`, four times in
  `pages-tag/src/styles/cascade.css` and four times in
  `pages-group/src/styles/cascade.css`. A `--danger-tint` and a hover step
  would take all thirteen. Nothing was invented to avoid the token; the numbers
  are the ones already in the files. Raised by the taggroup-fixes lane,
  corrected by the review3-tag-group reviewer, unchanged at
  `docs/briefs/review4-studio/REVIEW.md` section 6.
- **The weight of a text disclosure, and the alias chip's weight with it.**
  Down to two answers: `pages/`'s `.refract-pr-more` at `--fs-base` / 600
  (12.25px, `docs/briefs/review4-performer/REVIEW.md`) against the other three
  owned pages at `--fs-sm` / 500. The studio page took `--fs-sm` / 500 in
  studio-fixes-2 because that is also the house chip and two weights at one
  size was that review's finding; taggroup-fixes-3 took the tag and group
  reveals from 600 to 500 after recounting the tag band's type census at every
  width rather than at the design width only, which found the reveal is drawn
  only when its content is clipped, at 600 and below, where it put an
  11.2 / 600 rung beside the band's 46 chips at 11.2 / 500. Folding it is what
  took that band to seven pairs at 390 as well as at 1600.
  `docs/briefs/review4-tag-group/REVIEW.md` confirms all three reveals on the
  tag and group pages compute `--fs-sm` at 500 at every width measured. The
  last answer is the performer lane's. review2-studio asked that this be
  settled once across the owned pages rather than per band.
- **`stash-perf-empty` has no CSS rule.** refract.js adds the class to an empty
  stat pill and its comment says CSS dims it; nothing in `css/` matches it, so
  the DOM card draws an empty pill at full strength (its star peaks at 244, the
  same as a filled pill's) and the canvas grids now match that. Decide: add the
  dimming rule the comment promises (both the DOM card and the canvases follow),
  or drop the class and the comment. Raised by the grid-fixes-3 lane, still true
  at `docs/briefs/review4-grid/REVIEW.md` section 6.
  `docs/briefs/review4-performer/REVIEW.md` asks that this and the dash-strip
  row below be closed together, because they are one question.
- **The stripped O counter is drawn in `--accent-bright`, which is 3.92:1 on
  the light card.** `08_misc_mid.css` takes the pill off
  `.count-button.increment-only` on studio, group, movie, performer and scene
  cards and pins both halves to `--accent-bright`; measured on the live studio
  card that is rgb(168,85,247) against a 254 ground, under the 4.5 a count owes
  as the sole carrier of its information. The two plain chips either side of it
  are `--accent-ink` (rgb(81,28,129)), the shade F2(b) moved them to for
  exactly this reason, so the row is also three chips in two colours.
  entitygrids-fixes-3 made the canvas draw what the theme draws rather than
  diverge from it. Whether the theme should draw `--accent-ink` here is
  `08_misc_mid.css`'s call and it now reaches five lists rather than one
  (`docs/briefs/review4-entitygrids/REVIEW.md`). Rule 3.1 five. Raised by
  entitygrids-fixes-3.
- **Whether a hovered `.grid-card` should scale at all for a user who asked for
  less motion.** entitygrids-fixes-4 ruled that the canvas follows the CSS
  either way and measured it (top edge centroid 141.52 to 136.84 against the
  theme's 137.56, left edge 16.60 to 11.56 against 11.20, card box difference
  7.36 to 1.96), but says the question itself is `03_cards.css`'s and not the
  bundle's. Raised by `docs/briefs/entitygrids-fixes-4/BUILD_LOG.md`.
- **Imperial units on the performer read-out.** Either the tile carries the
  imperial half or the theme hides the imperial weight the way it hides the
  imperial height. performer-fixes-4 built one half of it (the weight tile
  reads `52 kg (115 lb)` on 257 and `58 kg (128 lb)` on 201, matching the
  theme's row) and left height dropping its imperial half, so the theme-side
  option was never put to the user. `format.ts`'s note about imperial units
  wants correcting whichever way it goes. Raised by
  `docs/briefs/review4-performer/REVIEW.md` N3.

## Open build items

### Performer page

- **The performer card shows one dash per empty stat** beside the ones that
  have values. Measured on 513, whose strip reads
  `RATING - AGE - O COUNT - SCENES 124`: three `.stash-perf-empty` elements and
  one real count. 1358 reads `RATING - AGE 33 O COUNT - SCENES 6`, two. On 775,
  where every stat is empty, the strip is not drawn at all, so "four dashes" was
  never the case. Should show nothing or a single line in place of each dash.
  Corrected by the review2-performer reviewer, re-measured at
  `docs/briefs/review4-performer/REVIEW.md`, which asks that it close together
  with the `stash-perf-empty` ruling above.
- **The theme's plugin-facing rules are scoped to `.refract-ph` and do not
  follow the owned band.** Measured on Ascension's rank badge, which polish-4
  item 8 fixed by adding one selector arm at (1,4,1); the descendant form
  `#performer-page .refract-pr` matched nothing because one element carries
  both classes. The sweep of the other plugin-facing rules for the same shape
  was not done. Raised by `docs/briefs/review4-performer/REVIEW.md` N1, one arm
  built by `docs/briefs/polish-4/BUILD_LOG.md`.

### Scene panel

Nothing open that belongs to this surface alone after scene-ship. Round 5's
release gate raised three (N1 two taps on the kebab at 390 left the panel
under the theme's scrim on the Markers and History tabs, N2 the tag chips
printed ungrouped digits, N3 the record row's four labels were English
literals), and all three are built and measured in
`docs/briefs/scene-ship/BUILD_LOG.md`. Its N4, the theme's bottom dock
covering the tab strip at 740 and 767 by 900, is not this bundle's: the
reservation is written on `.main.container-fluid` by the theme and computes
0px on a scene route, so it belongs with the dock row rather than with the
panel. Round 4
raised three that did (N1 the tab clicked on the way out of Edit was
discarded, N2 cancelling Merge put the theme's operations-menu overlay back
over the panel, N3 Escape closed the menu's paint and not its state), and all
three are built and measured in
`docs/briefs/scene-fixes-4/BUILD_LOG.md`. Its remaining items are the shared
standby module and the shared confirmation module below, plus the
transient-chrome sweep the scene panel now has and no other owned page does.
Its bottom dock having no bottom inset at 600 and 807, and the two horizontal
touch misses at 968 and 390 on the deliberately overlapping avatars, were
both accepted rather than filed
(`docs/briefs/scene-fixes-3/BUILD_LOG.md`).

**The dock's content reservation is now applied on the scene route, and that is
not what was covering the tab strip.** Two facts, which round 5 read as one.
review5-scene N4 measured `.main.container-fluid`'s `padding-bottom` at **0px on
`/scenes/<id>` against 88px on `/scenes` and `/performers`** at 767 x 900, on
both builds, so the last 81px of every scene page (the dock's 58px capsule plus
its 23px inset) sat under fixed chrome and could not be scrolled clear. Cause:
the two rules that own the page's outer padding on that route set it with the
`padding` SHORTHAND, which zeroes the bottom as a side effect, and both are
(0,5,1) against the reservation's (0,3,1) (`01_tokens.css`'s
`:has(> .row > :is(.scene-tabs, .image-tabs))` and `12_mobile.css`'s
`max-width: 768px` twin). **Closed by polish-ship** with one longhand at (0,6,1)
in `12_mobile.css`'s dock block: 0px to 88px at 767, 740, 600 and 390 on both
builds, the document growing by exactly 88 in each, `/scenes` and `/performers`
unchanged at 88, and 1440 unchanged at 0px because the block is inside
`max-width: 900px`. **What the reservation does NOT do is move the tab strip**,
and the review's hit test reads the same before and after: at 740 x 900 and
767 x 900 on first load all six tab centres hit `.refract-mobile-dock` on the
owned panel (strip centre y 836 and 851 against the dock's fixed band 819 to
877) and none of them does on the theme's (781 and 796). The strip's y is the
player's height plus the panel header above it (at 767: player 49 to 622, panel
from 622, the strip at 829 to 873), and bottom padding cannot change either. So
the residue is a separate thing: **the dock is fixed chrome over the viewport's
bottom 81px, and at a 900px-tall window the scene panel's tab strip lands in
that band at some widths on both builds** (the owned panel at 740 and 767, the
theme's at 790 and 807, from the review's own table). One 60px scroll cures it
and nothing is unreachable. Curing it outright means either the dock yielding on
the scene route or the strip becoming sticky, which is a design ruling and not a
cascade fix. Raised by `docs/briefs/review5-scene/REVIEW.md` N4, the reservation
built and the residue separated by `docs/briefs/polish-ship/BUILD_LOG.md`.

Raised by `docs/briefs/scene-sweep/BUILD_LOG.md`, which swept fourteen widths
against the theme's own page on the owned scene page:

- **The action bar's line break is keyed to a viewport number standing in for
  the toolbar's own width.** `cascade.css`'s wrap block moved from
  `max-width: 820px` to `519.98px`, measured: the control cluster spans 353.8px
  at every stacked width, the toolbar's padding and border take 22, and the
  tier chip is as wide as its longest label (UNRATED 75.30, PERFECT 5 92.70 on
  scene 2645, LEGENDARY 4.8 120.70 on scene 58961), so one line needs 496.5px
  of a toolbar that is the viewport less 19. That is right for this library's
  six control groups; one more injected button in the strip moves the real edge
  up 44px and the query does not follow. The author's own two screenshots
  demonstrate it: at about 530 the row breaks with the Advanced Rating heart
  present and the same row fits in the Edit shot where the heart had not been
  injected yet. The standing cure is a container query on `.scene-toolbar`, not
  taken here because `container-type: inline-size` also creates a stacking
  context on the element that holds the operations menu.
- **At 390 the strip cannot hold six control groups on two lines.** They need
  364.9px of room (four 44px round buttons plus 92.7 and 96.2 counter boxes) in
  a 351px content box, so the kebab takes a third line. It is right-aligned and
  in a 16px rectangle now rather than orphaned on the left of a pill, but it is
  still three lines. Curing it means a smaller horizontal floor for the counter
  pair or a scroll row.
- **The tag row's gaps are off the 3.6 gap scale**: `column-gap: 15px` and
  `row-gap: 9.3px` below 1200, both derived from the 44px overlay arithmetic in
  `responsive.css:258` rather than from the ladder, and both correct (restoring
  the chip recipe's 4.2px puts every tag chip back under the floor; the hit
  audit passes at 530 with zero short).
- **Micro-type contrast on the scene panel is under 4.5 and is not this
  bundle's**: `.st-tier-name` 3.49 to 3.94, `.refract-sp-label` and
  `.refract-sp-count` 3.90 to 4.08, `.refract-sp-tag-n` 4.29,
  `.refract-sp-date` / `-fps` / `-res` 4.26, computed over the composited panel
  background. **The theme's own page reads the same items at the same numbers**
  at the same widths, so it belongs to the shared type colour recipe and to
  foundations.
- **Focus after Stash's scrape dialog closes goes to `body`**, not to the
  control that opened it. Stash's own `ModalComponent`, and the same on Stash's
  own page.
- **The shared probe forces touch emulation below 600 on every resize.**
  `tools/measure/probe.js` sets `mobile: width < 600` in both the `PROBE_RESIZE`
  loop and the `resize` action step, so every lane measuring a narrow DESKTOP
  window has been reading overlay scrollbars and a coarse pointer. The
  difference is not cosmetic here: without the 15px scrollbar the toolbar is
  15px wider and the action bar reads as two rows at 390 where a real desktop
  window gives three. The scene-sweep lane added a `PROBE_NO_MOBILE` opt-out to
  its own copy; `tools/` is a junction and does not follow a worktree, so the
  shared file still does not have it. For the overseer.

The scene-fixes-3 log's closing fingerprint for
`pages-scene/dist/refract-scene.css` is wrong: it reads `f9981251fa98` and
the file hashes to `f609bab866da` with `\r` stripped, at that lane's own
commit `e06ed38`, at the deployed `3179d2b` and in the tree today. Corrected
in the scene-fixes-4 log rather than by editing the older one. Raised by
`docs/briefs/review4-scene/REVIEW.md`.

### Studio page

- **The studio page's scope control wants the tag page's
  `data-refract-other-scope` marker.** Closing T6 gave the tag strip an
  exception in `18_entity_pages`' zero-count hide: a destination that is empty
  at this scope and not at the other one is never hidden, marked by the owned
  tag page because only it knows both counts. The studio page is the other
  owned page with a scope control and has the same shape of hole.
  `pages-studio/dist/refract-studio.js` contains no `other-scope` marker,
  `pages-tag/dist/refract-tag.js` has one, and the CSS exception at
  `18_entity_pages.css:129` is still keyed on `.tag-tabs`, so nothing changes
  there until someone does. The latent case is a studio that lands on a content
  tab with a destination empty at narrow scope and non-empty at wide; it could
  not be demonstrated on 464, where Galleries, Images and Groups are zero at
  both scopes. Raised by the taggroup-fixes-2 lane, unchanged since round 3
  per `docs/briefs/review4-studio/REVIEW.md` section 6.

### Tag and group pages

Nothing open that belongs to these two surfaces alone after taggroup-fixes-4.
Their outstanding items are the veil and danger tokens above, the two Stash
rows under Inherited, and the shared modules below.

### Home page

- **`__refractFrontGates().config.ascension` reads false** while the mount log
  correctly names Ascension (front-fixes fixed the log, not the read-out).
  Confirmed by `docs/briefs/review4-front/REVIEW.md`: it reads false with the
  switch on and true with it off, and `refract-has-ascension` is present on the
  theme's page and absent on the owned one, so fixing the read-out means
  reading something other than the class. grid-fixes-5 hit the same wall on the
  performer grid, where `cfg.ascension` asks the document for
  `.hon-battle-rank-badge`, which only ever exists on the DOM card the grid
  replaces. Raised by the front-fixes-2 lane.

### Performer grid

- **The canvas grid's plain scroll is lumpier than the DOM's**, though it is
  faster on average. Measured by perf-scroll on
  `/performers?sortby=name&perPage=100` at 1440, dark, lite on, a scripted
  3000px wheel with the pointer OFF the grid so nothing is hovered: the DOM
  produces **1** frame over 32ms per scroll [1..5 across three runs] and the
  canvas 10 to 13, while the canvas serves more frames overall (531 against
  466) at a similar p95. The cost is `virtualize` mounting and unmounting
  `CardHandle`s as rows cross the buffer and the plate and thumbnail bakes
  those queue: `PLATE_BAKES_PER_FRAME` is 3 and `THUMB_BAKES_PER_FRAME` is 2,
  both spent on every frame of a scroll, and `drawImage` still reads 21ms of
  self time in a CPU profile of that gesture with nothing hovered. Present on
  `15d8d6d` and `f2c1c60` alike and untouched by perf-scroll's own fix, which
  was about the hover path. `grid-scenes/` and `grid-entities/` queue the same
  way and have not been measured. Closing it means a scroll-aware budget, or
  baking a plate at lower priority while the page is moving, which is a change
  to the thing the rebuild exists for and wants the overseer.
  `docs/briefs/perf-scroll/BUILD_LOG.md` section 5.
- **The first hover claim in a canvas grid costs 150 to 190ms where the DOM's
  costs 75 to 86.** Measured by perf-scroll at 1440, lite on, in six runs on
  `f2c1c60` (150, 156, 169, 169, 172, 192) and five on `15d8d6d` (144, 145,
  164, 181, 203), always 176 to 271ms into the gesture, which is the frame the
  pointer arrives. perf-scroll took the CARD BACK out of the per-row case, so
  a scroll no longer pays this per row, but the arrival still carries the
  first back plus `libraryHasCategories`, `loadCategoryOrder`, the lazy
  `bakeHoverFrame` and the flip tab's two textures on one frame. Pre-warming
  the two library queries and the tab textures at grid mount or on an idle
  callback is the obvious shape and was not taken unreviewed.
  `docs/briefs/perf-scroll/BUILD_LOG.md` section 5.
- **`longtask` never fires on this surface.** Chrome 153 headless reports
  `longtask` in `PerformanceObserver.supportedEntryTypes` and then emits zero
  entries through runs whose worst main-thread block was 190ms, measured by
  perf-scroll across every cell of its sweep. Any later lane planning to gate
  on long tasks should check that it fires before trusting a zero.

- **The favourite vignette under reduced motion, and where the static hearts
  land.** `03_cards.css` keeps the vignette static; grid-fixes-2 shows the heart
  at rest instead. The heart at rest is the ruled house answer for canvas (see
  Closed), and in the favourite's own 50.38px box under the mode the canvas
  draws 662 heart-pink pixels against the theme's 39, which is that ruling and
  not a defect. What is open is where the hearts land: in the picture's middle
  band the canvas draws **264 against the theme's 1199** under reduced motion
  and 692 against 1548 at default motion, while the whole-card counts stay
  close (2760 against 3122 at default). Raised by the scenegrid-fixes lane, the
  second clause by `docs/briefs/review4-grid/REVIEW.md` section 6 and carried
  into the row by grid-fixes-5.
- **The hit layer does not follow a floating tier's per-frame transform.**
  Recorded rather than built by `docs/briefs/grid-fixes-5/BUILD_LOG.md`,
  because a per-frame write to four inline styles per card is the churn the
  rebuild exists to remove, and under reduced motion the tiers do not float at
  all. This is the remainder of the hover-transform row the same lane closed.
  **Narrowed to the hit layer by grid-ship**: the DOM HOST does follow it now,
  because it carries another plugin's picture rather than a target and a card
  that floats out from under the Ascension read-out leaves the number off the
  caption it belongs to. One property on one element, so the cost the ruling was
  about does not arise. Measured on Abella Danger at 1440 over a full 7s float
  cycle: the badge's range matches the DOM card's to 0.03px in x and 0.05px in y
  and its width and height ranges are identical, where it had held one point
  while the card moved 1.92px around it. The targets are unchanged.
- **The canvas grids' strip height, the chin gap and the read-out's fallback
  rows were all one measurement generalised.** Closed by grid-ship on `grid/`:
  the stat pill's height is a constant 4px border plus `2.71rem * scale` rather
  than `42.6 * scale`, which was right only at the 0.85 step (41.94 against
  42.60 at scale 1, 30.56 against 29.82 at 0.7); the chin's column gap is 3.50
  and not 2.80; the read-out's row above a strip is a gap above the STRIP and not
  above its pills (6.58px); and a chin with nothing in it gives the read-out the
  strip's own place (4.57px). All three card shapes on `/performers` at 1440 now
  land within 0.02px. **Open on `pages-front/`**, which carries its own copy of
  `badgeRowFor`, `captionRowH`, `CHIN_GAP` and `resetCaptionRowH` and says so:
  all four are exported from `grid/src/grid.ts` now, for that lane to import.
- **The canvas's badge-ladder step disagrees with the theme's on some cards.**
  Measured by grid-ship on `/performers` at 1440: on 3 of 20 cards the canvas
  steps the strip to 0.85 where the DOM keeps it at 1, which puts their strip top
  and their read-out's row 5.70px below the theme's. The pill-width formula
  matches the stylesheet term for term, so what differs is a 2D canvas
  `measureText` against the browser's own text layout, over four pills against
  255.81px of room. None of the three is badged on that page. A text-measurement
  parity pass, not a constant.
- **The drawn country caption's ink is 0.57 to 1.13px above the theme's, and the
  theme has two answers.** The DOM caption row is 11.20 tall on a card Ascension
  badged and 10.08 on one it did not, sharing a bottom edge, so the caption text
  sits at 343.14 or 343.70; the canvas draws it at 342.57 either way, because the
  plate cannot know whether the plugin will badge a card. The same constant
  produces the hit box that `badgeRowFor` reads as the row, which lands the BADGE
  within 0.02px, so moving it to suit the ink would move the badge. Separating
  them (keep the row, drop the ink 0.84 so it is within 0.29px of both shapes) is
  one line and a ruling about which the drawn caption should follow. Measured by
  grid-ship.
- **`LABEL_MID` and `VALUE_MID` in `grid/src/plate.ts` are single measurements
  taken at badge scale 0.85 and multiplied**, which is the non-linearity the pill
  height had. Derived from the box they are 11.80 and 25.94 at scale 1 against
  the constants' 12.14 and 26.26, so the eyebrow and the value sit 0.34 and 0.32
  low inside a scale-1 pill and are exact at 0.85. `grid/src/back.ts` already
  computes its own from the box for this reason. Logged by grid-ship.

- **The hovered halo's fade cannot narrow its blur, so it lingers about 40 ms.**
  `grid-hover-fixes` gave the untiered halo the leave transition refract.js's
  `onLeave` writes (`box-shadow 0.22s ease`, line 12111), replacing a
  one-frame drop to zero. What is left is the shape of the decay, not its
  length: a CSS box-shadow transition narrows every layer's blur radius as
  well as dropping its alpha, so the value at a fixed distance falls faster
  than the alpha does, and faster the further out it is sampled. Measured 12px
  outside the card 57 ms into a leave, the theme reads 0.28 and the canvas
  3.81, and both are at zero by 145 ms; at 30px the theme is at 8 per cent of
  its start after 49 ms where it is at 33 per cent at 12px, so no single alpha
  curve fits both distances. Fitting an exponent to one sample would be a
  constant with no rule behind it. A short ladder of textures would close it.
  Raised by grid-hover-fixes.
- **`GLOW_PAD` is 120 and the widest halo layers reach further.** Perfect's
  `:hover` box-shadow ends in a 220px blur and its breathe keyframe in a 130px
  one, and the glow sprite is padded 120, so the halo is cut off square.
  Measured on Scarlet Chase at 1440 dark: the canvas tracks the theme within
  about 5 grey levels from 10px to 130px outside the hovered card (117.88
  against 117.23 at +30, 49.39 against 44.80 at +100) and then reads exactly
  0.00 from +140 out, where the theme still reads 11.29 at +140 and 6.50 at
  +160. Predates the lane; raising the pad grows every glow texture on every
  card, so it wants a ruling rather than a patch. Raised by grid-hover-fixes.
- **The breathing halo is one texture's alpha where the theme interpolates two
  stacks.** `tick` scales the baked peak from 0.72 to 1; `refractCardBreathe`
  interpolates each of six layers between two different values. Measured 2px
  outside a resting Bronze card, 100 samples over 8 seconds of its 7-second
  cycle: the theme's envelope is 141.36 to 168.14 and the canvas's 94.59 to
  192.23, so the canvas breathes about three times as wide. Pre-existing and
  untouched by the halo work; recorded because it is now measurable. Raised by
  grid-hover-fixes.
- **Under reduced motion the canvas card's 1.04 lift is a step where the
  theme's eases.** With no tilt bound, `03_cards.css` line 43's
  `transform var(--dur-enter) ease` governs the theme's card and
  `applyTransform`'s non-tilt branch writes the scale in one frame. Measured at
  1440: the canvas card's right edge goes 856.34 to 861.34 on the first frame
  after the pointer arrives, against the theme's 855.39, 857.59, 858.94,
  860.47, 860.89 over 176 ms. Raised by grid-hover-fixes.
- **The canvas card's back draws its title row about 8px higher and 4 to 5px
  left of the DOM back's.** Measured at 1440 on six flipped cards, the best
  alignment of the canvas back's gender glyph against the DOM back's
  `.refract-cb-gender` box is a shift of (-4..-5, -7..-8) px on every card, and
  the name moves with it; the same shift is there on the build before the
  gender-glyph fix, so it is the title row's layout, not the glyph. The canvas
  back's glyph also carries about 15% more ink than the DOM back's (80 against
  68 pixels on the transgender symbol). Raised by gender-glyph.
- **The canvas front's gender glyph sits 0.1 to 1.1px left of the DOM's**,
  by ink centroid at 1440 after the gender-glyph fix: -0.10 and -0.33 on cards
  at x 583.41, -0.83 and -1.13 at x 866.59, -0.63 at x 1149.78. The glyph is
  placed at the same card-local 11.49px as the DOM's 11.50, and the name shows
  a comparable shift, so this looks like the card texture's sub-pixel
  placement rather than the glyph. Not chased. Raised by gender-glyph.
- **No MALE, TRANSGENDER_MALE or INTERSEX performer exists in this library**,
  so those three were proved on FEMALE performers answered with those genders
  by a read-side substitution in the probe browser (`subst.js` in the
  gender-glyph scratch). A real one of each would close the loop. Raised by
  gender-glyph.

### Scene grid

- **The DURATION pill lacks the DOM's backdrop blur.** DEFERRED, twice over:
  the fix needs the plate baked against the cover rather than beside it, which
  is a phase and not a fix. Corroborated rather than re-litigated in review
  round 2: across 20 cards the drawn pill interior correlates with the cover
  behind it at 0.88 on the canvas and 0.89 on the DOM, so the transparency is
  there in both. The row said "duration and count pills" and that was wrong:
  `.stash-o-count` and `.stash-tag-count` compute `backdrop-filter: none` on
  the live DOM card and so does every ancestor up to `.scene-card`; only
  `.stash-duration-pill` has one (`blur(10px) saturate(1.4)`). Round 3 measured
  a residual BETWEEN the two count pills and attributed it here, and it was the
  shadow alpha; with that closed the same box reads 0.48 accent units from the
  DOM against 5.00 before. What is left is the duration pill's interior alone,
  **87.36 against the DOM's 94.04** in luminance, a gap of 6.68 levels
  (scenegrid-fixes-4, later than review4-scenegrid's 79.18 against 88.20, which
  was a different window on the same fact). Raised by review-scenegrid F12,
  carried by scenegrid-fixes and scenegrid-fixes-2, re-scoped by
  scenegrid-fixes-4 on review4-scenegrid N3.
- **The scene grid snaps its hover fades where the DOM transitions them.** The
  rating banner and the tier ribbon go to alpha 0 instantly on the canvas
  (scenegrid-fixes-2 N2) where the DOM eases them over 0.5s and `--dur-move`.
  Deliberate: every other hover response on the canvas card already snaps (the
  1.04 scale, the warmed rim, the checkbox appearing), and an eased alpha is
  one more thing lite mode would have to stop. Revisit if the card's hover gets
  a motion pass. Raised by scenegrid-fixes-2. The row previously said "the 2px
  lift"; the lift was removed by scenegrid-fixes-4, because `03_cards.css:118`
  scales the card and does not move it.

- **The scene grid draws no accent hover halo at all.** `.grid-card:hover`'s
  box-shadow (03_cards.css line 104) applies to `.scene-card`, which carries
  `grid-card`, and `grid-scenes/src/renderer.ts`'s `bakeHoverFrame` answers the
  whole rule with a 1.5px stroke at `shadowBlur 12`. The performer grid had the
  same rule drawn as three hard strokes and it measured 50.81 grey levels of
  lift at the card's edge against the theme's 13.95; the scene card's version
  has not been measured. The method is now written twice, in
  `grid-entities/src/plate.ts` (`bakeHoverFrame`) and in
  `grid/src/renderer.ts` (`bakeShadowStack`). Raised by grid-hover-fixes.

### Entity grids

- **Entity grid thumbnails are softer than the DOM's**, sharpness **0.79 to
  1.01** of the DOM's on tag, gallery and image cards after baking at 2x; the
  remainder is GPU minification. The only thing that closes it is a
  Catmull-Rom resample at about 62ms per thumbnail. Reported, not shipped.
  Re-measured over 24 covers on page one of `/tags`, `/images` and `/galleries`
  at 1440 by entitygrids-fixes-3, which names them: the floor is `/tags/381` at
  **0.790** and `/tags/376` at **0.795**, with the rest of `/tags` 0.847 to
  0.880, `/galleries` 0.870 to 0.921 and `/images` 0.932 to 1.009. Tag covers
  are worst because a 217.19 x 130.31 box is the largest downscale of the
  three. Five of the 24 read 1.000 to 1.001 and are not evidence either way:
  four are flat generated or placeholder covers with nothing for a resample to
  lose and one is an upscale. The metric is mean absolute first difference over
  both axes inside the picture box; review round 3 read 0.902 as its worst
  because it used mean gradient magnitude instead, which is why the row names
  the metric and the cover. Raised by the entitygrids-fixes lane, reproduced
  rather than closed at `docs/briefs/review4-entitygrids/REVIEW.md` R6 (0.786
  and 0.795 for the two worst, no change to the row needed), handed back
  untouched by entitygrids-fixes-4.
- **A canvas card whose screen x is a fraction has a softer rim than the
  DOM's.** Chrome snaps a border box to the device grid when it paints it; a
  texture at a fractional sprite position cannot, so the 1px rim spreads over
  two columns. entitygrids-fixes-3 closed the half that was the frame bake's
  own (the bitmap is rounded to whole device pixels and the sprite was sized by
  the nominal box, stretching the texture by that remainder: 0.17px at the right
  edge and nothing at the left, which is why the review saw an asymmetry), and
  cards near an integer now match the DOM (220.04 against 219.33 at
  `docs/briefs/review4-entitygrids/REVIEW.md`). The fractional ones do not:
  card 2's right edge at 856.60 reads 227.47 and 232.65 against the DOM's
  219.51 and 237.13 in light. Closing it means rounding each card's screen
  position, which is the card's real x, and the vertical half would be
  per-frame work during scroll. `grid/` and `grid-scenes/` draw the same way.
  Raised by entitygrids-fixes-3, handed back untouched by entitygrids-fixes-4.
- **`--shadow-2xl` is ADDED rather than swapped on the entity grid's hover
  glow**, because the frame is one texture shared by every card in the grid.
  It costs 0.01 grey levels in dark and 5 in light (canvas 192.06 against the
  DOM's 197.39). `grid/` and `grid-scenes/` bake their hover the same way and
  have not been checked. The residual of the hover-glow row entitygrids-fixes-3
  closed.
- **`grid-entities/`'s hover shape has not been measured.** `grid/` binds an
  explicit Set and `grid-scenes/` now binds the card host; whether the entity
  grids carry the hit-rect-only shape scenegrid-fixes-4 fixed on the scene grid
  is unknown. Raised by `docs/briefs/scenegrid-fixes-4/BUILD_LOG.md`, which is
  later than entitygrids-fixes-4 and says the measurement was not taken there
  either.

### Settings

- **"Reorders glide rather than snap" still describes an animation** in the
  Group plugins by enabled state help, the third of review3-settings R8's three
  bullets. The round-3 ruling to that lane named the other two strings only, so
  it was left as written rather than re-worded outside the ruling. Raised by
  review3-settings R8, deferred by polish-3, not re-flagged by
  `docs/briefs/review4-settings/REVIEW.md`, which notes a fourth slip of the
  same class one row above it (the View-mode minimiser's "single icon + expand
  chevron" and "Disable to use Stash's original button group").

### Theme-wide

These reach more than one surface.

- **The card's stat strip rounds a star rating to two decimals where Stash's
  own star row rounds to one, so one datum reads two ways in one viewport.**
  `refract.js:12693` computes `Math.round((ratingNum / 2) * 100) / 100` for the
  grid card's `.stash-perf-rating`, which prints `4.75` for `rating100` 95;
  Stash's `RatingSystem` prints `4.8` and its button's `title` says `4.8`. The
  page card the 1.24 performer page draws takes a different path
  (`refract.js:1196` drops the strip's `data-sig` so the cached record rebuilds)
  and prints `4.8`, so the two renderings agree there. The owned performer page
  is where they stop agreeing, because it renders Stash's own `PerformerCard`
  with the theme's grid strip on it and Stash's star row about 1,100px to the
  right of it: measured on 257 at 1600 dark, `RATING 4.75` on the card and
  `4.8` beside the stars. Two more sites share the two-decimal expression and
  would move with it: `refract.js:9686` (`refractFlipRating`, the card back,
  which exists specifically so the back and the front agree) and
  `refract.js:12372`. This is the theme's library-wide card code rather than
  anything `pages/` wrote, so it is a `refract.js` change in one place or a
  decision that the grid strip's second decimal is deliberate and Stash's row
  is the one that is lossy. **Needs the refract.js owner**: the performer-inventory
  lane does not touch that file. Raised by
  `docs/briefs/review5-performer/REVIEW.md` N4. Rule P3 and 6.20.
  Recorded beside it, because it runs the other way and is already right: the
  owned page's age read-out is correct where the theme's is not. 257 died in
  2017, the owned card reads `AGE 23` and the read-out says
  `AGE AT DEATH 23 (1994-08-23)` with `DIED 2017-12-05`, while the 1.24 page
  reads `AGE 32`, which is an age computed to today from the birthdate of
  someone who is dead.

- **Canvas shadows are DEVICE pixels, not user units.** Chrome does not apply
  the transform to `shadowBlur` or the shadow offsets, so every shadow baked on
  a 2x context is half the size it asks for. Closed in `grid-entities/plate.ts`,
  in `grid/src/plate.ts` and `grid/src/renderer.ts` (which redefine the three
  shadow properties in `makeCanvas` and carry the `DROP` factor, review3-grid's
  numbers being the proof), and for the two pill box-shadows plus the duration
  pill's own text shadow in `grid-scenes/src/plate.ts` (scenegrid-fixes-3 for
  the box-shadows, scenegrid-fixes-4 for the text shadow the first pass missed,
  which was review4-scenegrid N5). **FIVE sites in that file are still open**:
  the banner's neon chain and its number's text shadow, the avatar halo at
  `0 0 10px`, the studio logo's and the studio text's `0 0 3px` ink, the tier
  ribbon's and the sparkle's. They are NOT a straight multiply, because each was
  tuned against the DOM with the halving already in force and measured as
  matching; what they need is one lane that ports each from its CSS number,
  multiplies, and re-measures the element it belongs to.
  `pages-front/src/frame.ts` writes a raw 24 and a raw 12 and is untouched.
  Raised by the entitygrids-fixes-2 lane, halved by grid-fixes-3, re-scoped by
  grid-fixes-4 and again by scenegrid-fixes-4. The count of remaining sites in
  `grid-scenes/src/plate.ts` is FIVE, from
  `docs/briefs/scenegrid-fixes-4/BUILD_LOG.md`, which is later than
  review4-grid's six and review4-scenegrid's seven.
- **A canvas shadow inherits the SOURCE's alpha; a CSS `box-shadow` does not.**
  The other half of the same trap, and the larger half, so the lane that takes
  the five sites above must carry it or it will multiply the radius and leave
  the alpha, which is what round 3 did. Chrome multiplies a canvas shadow by
  the alpha of the shape casting it; CSS paints a box-shadow off the border BOX.
  Benched with the fill's alpha as the only variable, profiled outward from the
  shape's edge: the DOM's falloff is byte-identical at fill alpha 1.00 and 0.12
  (`103.4 81.6 61.0 44.1 30.2 ...`), the canvas at 0.12 reads
  `11.8 9.1 6.8 4.5 2.9 ...`, and its interior comes out too BRIGHT as well
  (55.1 against the DOM's 31.0) because the weak shadow is painted under the
  translucent fill rather than behind an opaque one. The remedy is the performer
  grid's from grid-fixes-2 finding 11 and it is exact: cast the shadow off an
  OPAQUE shape inside an even-odd clip that excludes the shape itself, then
  paint the translucent fill on top with no shadow (mean absolute error 27.34
  before, 1.81 after). Closed for `grid-scenes/`'s two pills through one helper
  called `shadowOff`; **every other site in `grid/`, `grid-entities/` and
  `pages-front/` that draws a shadow under a translucent fill is drawing it
  weak and has not been checked.** Raised by review4-scenegrid N3, measured and
  fixed for the scene grid by scenegrid-fixes-4.
- **The canvas hover does not draw the theme's 3D tilt or its glare, on any of
  the three grids. RULED for 1.25.0: not drawn, and named.** `initCardTilts` in
  refract.js binds `.grid-card, .scene-card, .performer-card, .wall-item`, and
  `.grid-card` is the class Stash's `GridCard` puts on all five entity types,
  so the tilt reaches every card on every one of the eight canvas lists. On
  hover it writes `perspective(800px) rotateX(...) rotateY(...)` from the
  pointer's position, `TILT_MAX = 12` degrees, plus a `.stash-tilt-glare`
  overlay whose white gradient is rotated to face the pointer and faded to
  `((x + y) / 2) * 0.18`. Measured at (150, 300) on `/studios?perPage=250`: the
  theme's card reports `matrix3d(1.04, ...)`, a glare inner layer at opacity
  0.0935 and 250 glare nodes, and the canvas draws none of it; at two pointer
  positions the DOM card's top-edge centroid moves 134.59 to 141.13 and its
  left edge 10.26 to 15.15 while the canvas's drawn card is byte-identical,
  mean absolute difference 0.000 against the DOM's own 5.914. Tilt on canvas is
  a later phase, the same ruling the performer grid took. It is now named in
  all three consoles (entitygrids-fixes-4, scenegrid-fixes-4 commit `68cbd36`,
  grid-fixes-5 commit `ce5de6a`). **The settings copy no longer names it**:
  polish-4 put the tilt in all three switch help texts and `polish-final`'s
  ruling 2 then struck every not-drawn clause from the three list rows, on the
  ground that the host lanes had closed the gaps the clauses listed. So the
  three consoles say it and the panel does not, which is deliberate and is the
  answer to the hand-over entitygrids-fixes-4 left for the overseer (the "four
  things" sentence it drafted was never needed). Measured by
  review4-entitygrids; the copy's current state read back from the live panel by
  polish-ship. Rule 6.21.
- **Hover popovers behind a card's counts** are absent on every canvas grid
  (performers, scenes, the five entity types). **Named in neither the settings
  copy nor the console**: `polish-final`'s ruling 2 struck the clause from the
  three list rows, and `knownGaps()` returns empty on all three grids, so no
  route prints a gap line either (review5-settings re-measured both). A build
  item for a later round. On the entity grids the chips
  carry their label as a native `title` tooltip: the words arrive after the
  platform's delay in an unstyled OS bubble where Stash's arrive at once in the
  themed bootstrap popover 6.8 re-pegs. **The `title` fallback is the entity
  grids' and not the performer grid's**: on `grid/` the hit-layer elements
  carry no `title` at all, only `aria-label`, and the two sub links are real
  links with real names, so nothing there is unreachable and nothing there says
  the words on hover (review4-grid section 6). On the scene grid the theme's
  grid-fixes-5 commit `ce5de6a`) and in the performer and scene grid switch
  help (polish-4 item 10). **What is left is the entity grids' switch help text
  in `refract.js`, which still says three things.** entitygrids-fixes-4 may not
  edit that file and left the replacement sentence for the overseer: "Four
  things are not drawn yet: the card's 3D tilt under the pointer and the glare
  that sweeps with it, the hover lists behind a card's counts, a studio's logo
  on gallery and image cards, and the moving preview on image cards." Measured
  by review4-entitygrids. Rule 6.21.
- **Hover popovers behind a card's counts** are absent on the scene grid and
  the five entity grids. **CLOSED on the performer grid** (grid-hosts,
  confirmed by review5-grid): the tag chip carries Stash's own `HoverPopover`
  with a `TagLink` per tag, identical to the DOM card's item for item across
  all 34 items, and the four count chips carry Stash's own `OverlayTrigger`
  tooltip with `PopoverCountButton.getTitle`'s string. On this surface the
  clause is now inverted as well: the tag hover list is present on the canvas
  card and absent on the theme's shipped DOM card, which hides the
  `.card-popovers` row. On the entity grids the chips carry their label as a
  native `title` tooltip instead: the words arrive after the platform's delay
  in an unstyled OS bubble where Stash's arrive at once in the themed bootstrap
  popover 6.8 re-pegs. **The performer grid's hit layer carries twenty
  `title` attributes**, all of them "Flip card", which is the DOM flip tab's
  own `title` reproduced, and its card hosts carry Ascension's seven tooltips,
  matching the DOM card's seven (review5-grid section 2.6 and finding N4). On the scene grid the theme's
  tag count pill opens a portal listing all ten of a scene's tags as chips, 11
  visible popup nodes, and the same pixels on the canvas have no hit element at
  all and open nothing, the performer circle being the exception because the
  canvas link carries a native `title` (review4-scenegrid). On the home page
  row 0 carries 18 `title` attributes on the owned page against 223 on the
  theme's (review4-front). **The keyboard half is CLOSED on the entity grids**
  (entitygrids-fixes-3, R5): a chip with no destination was a `<span>` outside
  the tab order and is a `<button>` with `tabIndex` 0 in it, ringed on focus,
  and it toggles the card while a selection is running. Reachable targets on a
  six-card `/studios?q=vixen` at 1440 go 28 to 30 against the DOM's 46, the
  remaining difference being the canvas collapsing the header and title into
  one hit and the O counter's two buttons into one target. `grid/` and
  `grid-scenes/` have not been checked for the same span.
- **The canvas grids ship ON by default in 1.25.0, and the three gaps that kept
  them opt-in are closed.** This row said the opposite for four rounds: three
  things a user could do on the DOM card and not on a canvas one (the card's
  back, Ascension's rank badge and score, and the hover popovers behind a
  card's counts), every switch opt-in and defaulting off, and the gap as the
  reason it stayed that way. `polish-final`'s ruling 1 flipped all nine
  switches to default on and `polish-final`'s ruling 2 struck the not-drawn
  clauses, because `grid-hosts`, `grid-back`, `scenegrid-hosts` and
  `entitygrids-hosts` closed the back, the rank and the popovers. Re-measured on
  the deployed candidate by review5-settings: nine rows render checked from an
  absent key on five consecutive cold loads, `/performers` draws 20 flip
  controls and 34 Ascension nodes with a "Flip card" hit, and `knownGaps()` is
  empty on all three grids. **What is left is the tilt and its glare**, which
  are the row two above and are ruled as not drawn for this release. Raised by
  review-grid, ruled on by review3-grid, overtaken by `polish-final`.
- **CLOSED. `prefers-reduced-transparency` strips every blur on every page, and
  it no longer does it one named surface at a time.** review4-settings N2 found lite mode leaving
  `blur(6px)` on the playing card's four performer stat badges, and polish-4
  closed the lite arm; review5-settings N6 found the other arm of the same
  cascade still open, because the `prefers-reduced-transparency` block in
  `01_tokens.css` names eight glass SURFACES (`.navbar`, `.card`, `.grid-card`,
  `.dropdown-menu`, `.modal-content`, `.toast`, `.detail-header`,
  `.detail-group`) and never reaches the badges, so `16_playing_card.css:536` won
  there for the reason it won in lite. **Closed for the badges by polish-ship**,
  with the same selector arm the lite sheet uses and the body class doubled to
  reach (0,5,1), since a media feature gives nothing to add to the chain.
  Measured inside `#refract-settings-section` at 1440 dark under
  `PROBE_MEDIA="prefers-reduced-transparency:reduce"`: elements whose computed
  `backdrop-filter` is not `none` go **10 to 6**, and the four that go are
  `.stash-perf-rating`, `.stash-perf-age`, `.stash-perf-ocount` and
  `.stash-perf-scenes`, whose `background-color` is `rgba(0, 0, 0, 0)` so the
  blur was the whole effect. **Six remain**, where lite reaches 0:
  `span.stash-duration-pill`, `div.stash-performer-popup`, two
  `div.refract-pc-tier-label`, `button.adv-favourite-btn` and
  `button.refract-card-flip-btn`. **The ruling came and `polish-ship-2` closed
  it**: reduced transparency means no `backdrop-filter` anywhere, and the answer
  is not another arm. The block now sets the whole blur ladder to `none` (all
  twelve tokens, the two deprecated aliases and the legacy name included), which
  neutralises 215 declarations, every `!important` one among them, at
  substitution time where no cascade can argue; plus ONE universal arm at
  `15_lite.css:24`'s own specificity for the eleven declarations on six surfaces
  that are written as a literal `blur()` rather than a token, none of which is
  `!important`. The eight-surface list and polish-ship's badge arm are kept as
  the record of what this block used to promise and are no longer load-bearing.
  Measured at 1440 dark under
  `PROBE_MEDIA="prefers-reduced-transparency:reduce"`, elements whose computed
  `backdrop-filter` is not `none`: settings section **6 to 0** and that whole
  route **19 to 0**, `/performers` **13 to 0** with the canvas grid on and
  **64 to 0** with it off, `/scenes` **57 to 0**, `/performers/257` **64 to 0**,
  `/scenes/103836` **217 to 0**, `/` **9 to 0**, and the toolbar pill's
  generated `::before` **1 to 0** on each list route. Plain dark with the feature
  off is unchanged on all of them, and a full computed-style census of
  `/performers/257` (696 properties over 1,317 rendered elements, plus both
  pseudo scopes) moves in exactly thirteen: the twelve tokens and
  `backdrop-filter`. **Two things the close turned up, both filed below**: lite
  mode itself does not reach 0 either, and `DESIGN_SYSTEM.md` 3.2 still describes
  the old per-surface promise. Raised by
  `docs/briefs/review5-settings/REVIEW.md` N6, ruled on at the release gate,
  closed by `docs/briefs/polish-ship-2/BUILD_LOG.md`.
- **Lite mode leaves two blurred elements on a list route, for the same reason
  reduced transparency used to leave six.** Measured by `polish-ship-2` on
  `/performers` at 1440 dark with `refract.liteMode` pinned on
  `Storage.prototype`: `15_lite.css:24` is (0,2,1) and loses to
  `09_buttons.css:295` (the sort-by button, (0,5,1) `!important`, `blur(14px)`)
  and to `09_buttons.css:662` (the floating pager capsule, (0,3,1)
  `!important`, `blur(24px)`). So "lite strips backdrop-filter everywhere" is
  two rules short of true, and the lite sheet's own comment says not to answer
  that by growing the universal rule. The cure is the one reduced transparency
  now uses and it is two lines: set the ladder to `none` under
  `body.refract-lite` as well, and keep the universal arm for the literal
  blurs. Not done here because the ruling was about reduced transparency and a
  second mode changing at the gate is a second thing to re-measure. For the
  overseer.
- **`DESIGN_SYSTEM.md` 3.2 still says reduced transparency drops blur "from the
  named surface classes".** That sentence is now wrong: the feature drops every
  blur on every page. One sentence, in the foundations lane's file, so
  `polish-ship-2` did not touch it. For the overseer or the bible-keeper.
- **`prefers-reduced-transparency` is unanswered in `pages-front/` and
  unchecked in `grid-entities/`.** Measured on the home rows by
  `docs/briefs/review4-front/REVIEW.md` F12: with the feature emulated the page
  reads 3 canvases, 24 hits, 441 nodes, rows 282.80 / 509.80 / 509.80 and
  signature `tR--s-------------|t|rating,age,o,scenes`, which is the plain dark
  run to the node. `grid/` has answered it since grid-fixes-2 and
  `grid-scenes/` since scenegrid-fixes-4. Raised by review4-scenegrid N4.

### Shared modules

- **Three renderers draw CSS box-shadows and two of them hold the method.**
  `grid-entities/src/plate.ts` wrote it first (`bakeHoverFrame`: inflate by the
  spread, blur, cut back to outside the border box, cast from a proxy on the
  far half of a double-width bitmap because a source entirely off the surface
  casts nothing, draw the list back to front); `grid/src/renderer.ts` now has
  its own copy as `bakeShadowStack` after the performer grid shipped three hard
  strokes instead; `grid-scenes/src/renderer.ts` has neither and draws no halo.
  The performer grid's copy is a function with a `ShadowLayer[]` parameter and
  would move to a shared module unchanged, the way `tilt.ts` did. Needs the
  overseer, because it crosses three bundles. Raised by grid-hover-fixes.

- **The owned pages disagree about how a hand-over ends.** The tag and group
  pages return from edit on `.detail-header.edit` leaving (`useReturnFromEdit`)
  and from their More actions door on Escape (`useEscapeToReturn`). The
  performer page returns from edit on the same signal, from the same file
  copied byte-for-byte (`pages/src/useHandBack.ts`, performer-fixes-2), and
  since performer-fixes-4 it returns from More actions on Escape as well, so
  the three surfaces that have both doors now answer alike; the performer page
  keeps its explicit control beside the key, which the tag and group pages do
  not draw. The scene and studio pages take neither yet. Closes when one
  contract is chosen and one module holds it. **The count is FIVE verbatim
  copies**, re-counted in the source by studio-fixes-4:
  `pages/src/useHandBack.ts`, `pages-group/src/group/useHandBack.ts`,
  `pages-scene/src/scene/useHandBack.ts`,
  `pages-studio/src/studio/useHandBack.ts` and `pages-tag/src/tag/useHandBack.ts`.
  The row's old sentence about a fourth copy being the moment to write the
  module is itself a copy overdue. Raised by the review2-performer reviewer,
  corrected by studio-fixes-4 and `docs/briefs/review4-studio/REVIEW.md`.
- **A hand-back has to give a plugin its nodes back, and three pages have not
  been taught how.** Measured on the performer page (review round 3 finding 1,
  built by performer-fixes-3): unmounting the band on Edit or on the More
  actions door destroys everything a plugin appended to it, and Advanced Rating
  re-injects only on a CHANGED `stash:location` pathname, which a hand-over is
  not. Its button went 629 nodes to 623 and stayed gone until the next
  navigation. Re-dispatching the signal does not reach it: the plugin reads
  `window.location.pathname` itself and compares it with its own `lastPath`, so
  no event this page can fire looks like a route change. The cure is in the
  page: the band stays MOUNTED for the length of the hand-over and leaves the
  DOCUMENT through a portal whose container the route lifts out, so React's tree
  and every injected node survive while nothing of ours answers a `document`
  query. `display: none` is not enough and the reason generalises: Ascension and
  performerSource both dedupe on whether their own node exists anywhere in the
  document, and performerSource takes the first `.details-edit` it finds, so a
  hidden copy costs Stash's own header three controls for the length of the
  hand-over (the rank badge, the record pill, and both image buttons).
  `pages/src/performer/PerformerRoute.tsx` holds the mechanism
  (`useStandbyStage`) and `PERFORMER_ROUTE_MAP.md` item 1 holds the contract.
  **The scene panel has taken the same port** (`pages-scene/src/scene/SceneRoute.tsx`,
  scene-fixes-3, review round 3 finding 1): measured there, Edit or Merge took
  the rating group from 3 children to 1 and the strip from 9 visible controls to
  8, and the control that went was the same plugin's favourite heart; after the
  port it reads 3, present and 9 at rest, after the round trip and 2.5s later,
  at both 1600 and 390, over five round trips. One thing had to change: on the
  scene page the stage cannot be a `display: contents` wrapper, because
  `07_scene_details.css` and `01_tokens.css` build the whole two-column scene
  layout out of `.row:has(> :is(.scene-tabs, .image-tabs))` and
  `display: contents` is transparent to LAYOUT but not to SELECTORS. The stage
  there IS `.scene-tabs`, inserted as the SIBLING of a `display: contents`
  marker React renders, so the panel's root stays a direct child of Stash's row.
  **So the stage now exists in two shapes and wants one module**, with the stage
  element and its insertion as the parameters (scene-fixes-3 point 4).
  **The studio, tag and group hand-backs still want the same port**: each
  unmounts its header on the way over, each is a surface a plugin can anchor
  on, and a per-lane patch would give five pages five contracts. Each needs the
  same check the scene page needed, which is whether anything selects its root
  by position. **Measured on the studio page** (review round 4, N2 and N3), on
  both doors: a stand-in plugin that copies Advanced Rating's two documented
  behaviours appends one node to the band, and Edit then Cancel takes
  `#studio-page` from 1,191 nodes to 318 to 1,190 on the details-panel door and
  527 to 221 to 526 on the page-override door. The one node in each difference
  is the plugin's, and it never comes back, because the page never navigated.
  Nothing on this Stash anchors on a studio header today
  (`advanced-rating-ui.js` declares `scene` and `performer` only, and a sweep of
  `#studio-page` for a class neither Stash nor the theme mints finds only
  refract's own injections), so on that surface the mechanism is real and the
  victim is hypothetical. The studio page also carries the STANDING-STATE twin
  of it (N3): on the details-panel door, which is every released Stash, Stash's
  own `.detail-header` stays in the document at `display: none` with 14 buttons
  and links inside it, so the document holds two `.details-edit` and the FIRST
  in document order is the invisible one, permanently rather than for the
  length of a hand-over. That is not an accessibility defect (`display: none`
  takes the subtree out of both the accessibility tree and the tab order: 132
  visible focusable elements with the switch on against 133 with it off), and
  it is the price of a decision that is otherwise right, because Stash's panel
  has to stay mounted for the Edit button to reach Stash's own toggle. The same
  answer closes both: out of the DOCUMENT through a portal the route lifts out,
  not `display: none`. Filed rather than built by studio-fixes-4, because a
  fifth per-lane copy of `useStandbyStage` is the thing this row exists to
  prevent. **The hand-over itself still loses the plugin's node, and that half
  is accepted for 1.25.0.** The standby stage cures the hand-BACK: the band
  comes home with every injected node on it, five trips out of five. What it
  does not cure is the hand-over, because the stage leaves the document with the
  plugin's node inside it while Stash's own header renders a fresh
  `.quality-group` that Advanced Rating never re-polls: `onLocationChange`
  compares `window.location`'s pathname against its own `lastPath` and a
  hand-over changes neither. Measured by the review on 265 at 1600 dark with
  real pointer clicks, and confirmed on 257 by the performer-fixes-4 lane: the
  header Stash hands the user carries the identical class string to the one the
  theme's page shows all the time (`detail-header full-width refract-ph
  refract-ph-hang`), one `.quality-group` and one `.rating-stars`, and zero
  `#perf-rating-trigger` where the theme's page has one; the same for the Edit
  form. It is one control missing for the length of a hand-over against three
  missing for the same length under the `display: none` alternative, so the
  trade is the right way round and the residue is the cost of it. Leaving the
  injected node on Stash's group on the way out is the shape of the answer, and
  it belongs in the shared standby module rather than in one page, because all
  five pages will want the same contract; the review that raised it says the
  acceptance itself may belong to that module rather than to one page. Raised by
  the review3-performer reviewer, built on the performer and scene pages,
  extended by review4-performer N2 and by studio-fixes-4 N2 and N3.
- **The theme is its own first plugin, and its view minimiser does not come back
  from an Edit hand-back on either build.** The row above, read one level out.
  Measured by review5-studio finding 3 on studio 47: loaded, the page holds one
  `.stash-view-wrap` and one `.stash-view-trigger`; a real Edit then a real
  Cancel takes both to **zero** and they are still zero 6s and 14s later, at
  259 nodes down to 251. **Identical with `refract.ownStudioPage = "0"`**
  (264 down to 256), so it is `refract.js`'s own injection and its own
  re-injection path, not the owned page's hand-back, and the theme's restyled
  studio page loses the control the same way. Eight nodes go each time:
  `div.stash-view-wrap`, `div.stash-view-panel`, `button.stash-view-trigger`,
  `button.stash-view-active-ind` and two `svg` with their `path`. Filed here
  rather than on a lane's list because the mechanism is the one this row already
  describes and the victim is the theme; the cure is the same shared standby
  contract, or `refract.js` re-polling on a signal a hand-over actually fires.
  Raised by `docs/briefs/review5-studio/REVIEW.md` finding 3.
- **A hand-over stage must be SWEPT of the theme's transient chrome before it
  leaves the document, and only the scene panel has been.** `refract.js` paints
  proxies and overlays INTO the surfaces the owned pages now own, and it
  addresses them afterwards through `document.querySelector`. A stage that
  lifts its root out of the document lifts those with it, so the theme cannot
  find its own node to tear down and the node comes back with the panel. The
  instance is the scene panel's operations menu (review round 4 N2): three real
  clicks, kebab then Merge then Cancel, and the restored panel carried
  `.st-op-menu-overlay`, an `rgba(0, 0, 0, 0.6)` scrim at `21, 90.8, 373, 888`
  with seven items painted at full opacity, `document.elementFromPoint` at the
  Details tab, the Markers tab, the kebab and the title all returning the
  overlay, and the click that dismissed it spent on dismissing it rather than
  on switching tab. Closed for that page by scene-fixes-4 with a sweep on the
  way out (`STAGE_TRANSIENT_CHROME` in `pages-scene/src/scene/SceneRoute.tsx`)
  plus pressing the theme's own overlay item rather than the native
  `.dropdown-item` behind it, so the theme runs its own teardown: after Cancel
  the overlay count, the painted items, `.dropdown-menu.show` and
  `aria-expanded` are 0, 0, 0 and false at 1600 and at 390, every hit point
  returns the panel's own element, and a click on Markers switches the tab.
  **No other owned page has been swept.** When the standby stage becomes one
  module, "what the stage must shed before it leaves the document" is a
  parameter beside "which element is the stage", and each page needs its own
  answer: grep `refract.js` for what it appends to that page's root, gate or
  sweep each one. Raised by `docs/briefs/review4-scene/REVIEW.md` N2, built for
  the scene panel by `docs/briefs/scene-fixes-4/BUILD_LOG.md`.
  **The second half of the same row: which presses the theme's transient chrome
  answers.** Sweeping the stage on the way out says nothing about what happens
  while the overlay is UP, and `refract.js` dismisses its scrim only when the
  press lands on the scrim itself (`if (e.target === overlay)` in
  `buildOperationMenuOverlay`). A press on the card's own face dismisses nothing
  on ANY panel. It is invisible on the theme's own panel only because of
  geometry: the card is `calc(100% - 2.5rem)` wide to a 320px maximum and
  centred, so at 390 its right edge is x 355, and the theme's kebab sits at
  x 367 while the owned strip's sits at 354.8. Measured at 390 x 844 on 103836,
  six real taps per tab: on Markers and History, where the pane is short enough
  for the card to be drawn over the strip, `document.elementFromPoint` at the
  owned kebab's centre returned `DIV.st-op-menu-card` and the overlay stayed
  painted from tap 2 to tap 6 with the component reporting closed
  (`docs/briefs/review5-scene/REVIEW.md` N1). Closed for the scene panel by
  scene-ship IN THE BUNDLE, not in `refract.js`: a capture-phase click listener
  on the strip closes the overlay and the menu together unless the press is on
  an item or on the kebab. The selector and the removal moved to
  `pages-scene/src/scene/themeChrome.ts` beside the sweep, because they are the
  same two facts. **The latent fault in `refract.js` is still there** for every
  other surface it paints that overlay into (`.image-tabs`, `.gallery-tabs`):
  one line, `e.target === overlay` to "the press is not on an item", would close
  it everywhere, and it is the overseer's call because it is the theme's file.
  Until then, any owned page whose stage carries that overlay needs the same
  listener, and the stage module's "what the stage must shed" parameter wants
  "which presses it answers" beside it. Raised by
  `docs/briefs/review5-scene/REVIEW.md` N1, built by
  `docs/briefs/scene-ship/BUILD_LOG.md`.
- **A shared confirmation module, and one rule for where the keyboard lands.**
  Three owned pages now behave three ways on the same key. studio-fixes-4 and
  performer-fixes-4 both moved their dialogs' first stop onto Cancel after
  measuring that Tab then Enter had put `MetadataAutoTag`, `StudioDestroy` and
  `PerformerDestroy` on the wire; taggroup-fixes-4 did the same for all three
  tag and group dialogs, with zero mutations across twelve after-runs.
  performer-fixes-4 wrote `useCancelFocus` as its own file so the other lanes
  can take it, and taking it is their work. scene-fixes-3 deliberately did NOT
  wire it: on the scene panel the first tab stop is a checkbox in the body, so
  Tab then Enter already leaves the Delete dialog open with no mutation, and
  with the hook wired Tab moves onto Delete and Enter activates it (dialogs
  open 1 to 0, route to `/`). The rule that holds for both shapes is not
  "focus the last footer button" but "put the keyboard on Cancel only where
  doing so also takes the accept off the Enter path", which is true when Cancel
  is the last focusable and false when it is not; the one-line
  `ModalComponent` discriminator is recorded in
  `docs/briefs/scene-fixes-3/BUILD_LOG.md`. Escape differs three ways too:
  it closes both performer dialogs (that page carries its own handler), closes
  neither studio dialog nor either tag or group dialog (Stash's `AlertModal`),
  and does not close the scene panel's dialogs because `ModalComponent` passes
  `keyboard={false}`. Nobody may pick the rule unilaterally, because the scene
  panel would regress under the performer page's. Raised by
  `docs/briefs/review4-studio/REVIEW.md` N1, `docs/briefs/scene-fixes-3/BUILD_LOG.md`
  and `docs/briefs/performer-fixes-4/BUILD_LOG.md`.
- **The action row's labels and the delete question are hardcoded English on
  all four owned pages, where Stash localises them. It is FIVE files, not
  four: the scene panel's record row was the fifth, and scene-ship closed
  that one.**
  `pages-studio/src/studio/ActionBar.tsx` writes the literals `Edit`,
  `Auto tag&#8230;` and `Delete`, and `"Delete " + studio.name + "?"` for the
  confirmation, where `ui/v2.5/src/components/Shared/DetailsEditNavbar.tsx`
  uses `actions.edit`, `actions.auto_tag`, `actions.delete` and
  `dialogs.delete_confirm` ("Are you sure you want to delete {entityName}?").
  `pages-tag`, `pages-group` and `pages/src/performer` each write the same two
  literals in their own `ActionBar.tsx`. The odd part is that the same file
  went to real trouble to localise the Auto tag warning:
  `AUTO_TAG_MESSAGE_IDS` carries three of Stash's own message ids through
  `FormattedMessage` with an English fallback, so on a non-English Stash a
  translated warning paragraph sits above three buttons that did not translate.
  On an English Stash the difference is invisible and the owned delete wording
  ("Delete Brazzers?") is the better sentence by 6.21. P6, read at the level it
  is meant: a translated label is something Stash did. `plugin-api.ts` already
  publishes `formattedMessage()` for exactly this, so the labels are three call
  sites away and the dialog is one more with an `entityName` value. Left for
  one shared pass across the four `ActionBar.tsx` files rather than four copies
  of a fix: studio-fixes-4 owned `pages-studio/` only and a fix in one of the
  four would have made the divergence worse rather than better. Raised by the
  review4-studio reviewer as N4.
  **The fifth file was `pages-scene/src/scene/DetailsPanel.tsx`**, which wrote
  `Added`, `Updated`, `Code` and `Director` for four lines Stash's own scene
  panel carries as `created_at`, `updated_at`, `scene_code` and `director`
  (`review5-scene/REVIEW.md` N3). scene-ship closed it in that bundle, because
  the four action rows share a component shape and this row shares nothing with
  them, so waiting for their pass would have held one panel's five words for a
  refactor of another surface. What it settled that the four still have to
  settle: the wording is Stash's, not ours, even where ours is shorter
  (`scene_code` is "Studio Code"); the fallback is the same catalogue's en-GB
  text rather than the literal that was there; and `formattedMessage()` was
  added to `pages-scene/src/plugin-api.ts` as a copy of the other bundles'
  helper, so the shared pass has a fifth identical copy to fold in rather than a
  fifth different one. The measured cost is a layout one and belongs with the
  fix: Stash's longer labels wrap the record row one line further, so the tag
  fold gives up two chips in the lead row at 1440 and 1600 (21 to 19, the
  disclosure reading "5 more tags"), and the panel at 390 is 44px taller.
  Whichever page takes the shared pass next should expect the same, because
  every one of these labels is longer in Stash's words than in ours.
- **Rig additions still outstanding after the last sweep of
  `tools/measure/probe.js`.** The shared probe now carries PROBE_HOVER,
  PROBE_MEDIA, autoplay, the `Storage.prototype` seeding, the two-dev-plugin
  recipe and `PROBE_CLICKS` (see Closed). Five asks have accumulated since and
  each is recorded in a build log: `PROBE_MODS` and `PROBE_TARGETS`, asked for
  in round 3 and still absent, so a ctrl-click is still an ordinary click on
  the shared harness (`docs/briefs/review4-front/REVIEW.md`); a real wheel,
  because `PROBE_ACTIONS`' `scroll` step dispatches
  `Input.dispatchMouseEvent` with `type: mouseWheel`, which in this headless
  setup moves neither build at 120 or at 3 x 300, where
  `Input.synthesizeScrollGesture` would (same file); and three that live only
  in polish-4's private copy, `PROBE_AX_SEL` printing `pressed`, `selected` and
  `focusable`, a `moveSel` action and a `type` action
  (`docs/briefs/polish-4/BUILD_LOG.md`). `PROBE_MEDIA` is also still applied
  after the settle, so a mount signature reads without the mode letter while
  `__refractFrontGates().config` correctly reports the emulated feature. This
  is the fifth round in which additions have been written privately rather than
  shared.

### Round 6 residues, all 1.25.x

- **Scene grid scrubber tile index** differs from the DOM's by one tile of 81 at some pointer positions (Math.floor on a fractional offsetX; the tilted DOM divisor wobbles). Canvas is the more precise; low harm. Raised by review6-scenegrid.
- **Performer read-out gap after the avatar pop**: canvas 5.82 against the theme's own 0.70, because refract.js reads the link rect before its transform lands; the theme is the one that is wrong. Raised by review6-scenegrid.
- **Fit ladder step parity** on 2 of 12 shared cards at 1440 (caption row 5.69px below the theme's), a text-measurement question in grid/src/plate.ts; and the stripless card's country caption 4.63px high. Raised by review6-front.
- **The DOM image card's `.preview-button` is drawn 240px below its card** (top: auto displacement), a theme CSS row; the canvas glyph sits where the theme means it. Raised by review6-entitygrids.
- **FontAwesome marks 0.75px low on non-segmented chips** (`BTN_FA_TOP` exists in grid-entities); the organized chip's letterboxed width; the count-row wrap width (`cardW - 2 x SECTION_PAD_X` against the DOM's `cardW - 2`). Raised by entitygrids-ship-2.
- **The flip tab's glyph reads 1.93:1 in light** on both the owned and the 1.24 performer page (the theme's own recipe). Raised by review6-performer.
- **The return bar's stacking rule and the 576px card-width crossing** fixed on the performer page (performer-ship) are general to the scene, studio, tag and group owned pages, which ship the same return bar and hand cardWidth to a Stash card across the same line; their round-5 and round-6 resize sweeps read no divergence, so this is a code-hygiene port, not a measured fault. Raised by performer-ship.
- **Lite mode still leaves two blurs** (09_buttons.css: the sort-by button and the floating pager capsule); reduced transparency now leaves none. DESIGN_SYSTEM 3.2's blur sentence is stale. Raised by polish-ship-2.
- CLOSED by performer-sweep: **The narrow tab strip does not open on its own active tab.** The entity and scene strips scroll horizontally below 900px; land on `/performers/864/appearswith` at 390 and the strip starts at `scrollLeft 0` with the active tab off the right edge. performer-narrow-fixes gave the row a visible scrollbar on pointer devices so the overflow can at least be seen and reached, but scrolling the active `.nav-link` into view when the strip overflows is a refract.js change that lane did not take. Raised by performer-narrow-fixes.
- **The new 6px tab-strip thumb reads as an underline when the overflow is small**: at 576 on the owned performer page it fills about 96% of the track. It is honest (36px of 543 hidden) and it disappears at 617 where the row fits, but a minimum thumb inset would read as a scrollbar rather than a rule. Raised by performer-narrow-fixes.
- **The tab-strip thumb, confirmed at 570.** performer-sweep measured the same row on performer 46 at the width the author was looking at: scrollWidth 554 against clientWidth 501, a 6px bar present (`offsetHeight - clientHeight` 8, 2 of it the border), and a thumb about 90% of the track. The author read it as "NO visible scrollbar". The lane declined to change it: 6.10 says the track is transparent always, so a minimum thumb inset or a scroll-driven edge fade is a bible ruling rather than a lane fix. The strip is now reachable by wheel and opens on its active tab, so this is legibility alone. Raised by performer-sweep.
- **The list stats caption vanishes at 901 and above on every entity detail page**, owned and theme alike, and is visible below it. `09_buttons.css` hides `data-pager-row="hide"` and `04_filters.css` re-asserts the caption only under `body.stash-route-scenes`, so `/scenes` keeps its top-right totals and the performer, studio, tag and group scenes tabs lose theirs the moment the window passes 900. Measured `display: none` at 1000, 1100 and 1440 and `flex` at 390 through 900, on performer 46 in both switch states. performer-sweep fixed the doubled count below 901 and did not take this: re-showing it at desktop is a layout decision for the entity pages, which reserve no slot for it. Raised by performer-sweep. stats-caption (2026-09-27) narrowed it: the top-level list routes (/scenes, /performers, /studios, /tags, /groups, /galleries, /images) now carry the /scenes caption at every page count above 900, and below 901 every list including these tabs takes one pill at every page count. The entity tabs above 900 still hide it on many pages and show a centred pill on ONE page (measured on performers 26 and 201 at 1440), because the untagged one-page row falls through to 04's default; both halves of that belong to the same layout decision. **Closed by stats-redesign (2026-09-27):** the 901 placement is keyed on `.sidebar-pane-content > .pagination-index-container`, the container every list including the entity tabs uses, so performers 26 and 201 at 1440 read the /scenes caption (gap -1.89 to the toolbar, 5.69 to the grid, 6.88 inside the card row, no overlap).
- **A zero-result list shows nothing in its grid area**, only the caption's "0-0 of 0" (measured on `/scenes?q=zzqqxxnomatch` at 613). Stash's own state; DESIGN_SYSTEM 6.22 says nothing is designed there yet, so the caption keeps Stash's text in the house pill and the grid is untouched. Raised by stats-caption.
- **The list totals caption can sit on a tiered card's halo.** On /performers (random sort) a high-tier card in the first row throws its glow up under the caption row, which becomes the caption's ground: 3.87:1 on `/performers?q=luna` at 1440 dark and 4.26 for the per-page read-out on `/performers` at 807 dark, against 5.79 to 6.06 on the plain page ground everywhere else (stats-redesign, rendered pixels). Options: a little more gap to the grid on routes with tiered cards, or accept it as a listed 3.9 exemption. Raised by stats-redesign.
- **Only /scenes reads its totals as "N scenes".** The author's redesign (122fcc3) reformatted /scenes to "N scenes · duration · size"; /performers, /images, /galleries and the rest still read Stash's "1-40 of 1,279", so the caption says the page range on those routes and the total on /scenes. Carrying "N performers" etc. is a refract.js text change and a wording decision (English nouns, as /scenes already hardcodes). Raised by stats-redesign.
- **The owned performer page's 44px button floor is width-driven while its chip hit bands are now pointer-driven.** performer-sweep moved the tag and Stash ID `::after` bands and their inflated row gaps behind `(pointer: coarse)`, because a 44px band on a 24px chip costs 20px of every row gap on the page, and left the `min-height` / `min-width` floor on the page's buttons at every pointer, because a 44px button costs only its own box. The asymmetry is argued in `responsive.css` and is deliberate. If the floor is ever made input-driven too, review 6b's 44px readings at 600 and 390 will need `PROBE_MEDIA` pointer emulation to reproduce. Raised by performer-sweep.
- **The owned performer page card is not a deterministic witness at 1440.** Two cold loads of the SAME build, both under `prefers-reduced-motion: reduce`, differ by 31,703 pixels with a max channel delta of 217, bounded exactly by the card's box and nothing else. Review 6b's O4 said this of 257 from its box; performer-sweep measured it on 46 from the pixels. A pixel gate at 1440 must mask the card or it fails against itself. Raised by performer-sweep.
- **Below Stash's 767px the open filter sidebar lies over the left column of cards.** Stash's own design (`Sidebar.tsx:23` sets `fixedSidebarMediaQuery` to `max-width: 767px` and only closes on an outside click at that width), measured identically before and after performer-narrow-fixes, and the theme gives the panel no scrim of its own. Raised by performer-narrow-fixes.

### Phone sort sheet

- **The saved-filter menu's "Set as default" footer sits over its last row at
  390.** With the menu now on screen (phone-sheet), `/scenes` gives a 340 x 313
  modal holding eight filters, and Stash's own footer is positioned over the
  bottom row rather than after it, so "def" is half covered
  (`docs/briefs/phone-sheet/shots/after-scenes-390-06-saved-menu.png`). The
  panel scrolls, so nothing is unreachable. It is Stash's own
  `.saved-filter-list-menu` layout meeting a 70vh modal, and fixing it means
  giving that panel phone rules of its own in `12_mobile.css`, which is a
  wider job than making the menu visible. Raised by phone-sheet.
- **Only three of the eight list routes were swept.** phone-sheet measured
  `/scenes`, `/performers` and `/images` at 390 and 430. `/galleries`,
  `/studios`, `/tags`, `/groups` and `/scenes/markers` were not opened. The
  operations-menu selector matches the class every one of them uses (read from
  the fork's `*List.tsx`), the saved-filter rule is route-independent and the
  deferral lives in the shared action handler, so the expectation is that they
  are covered, but the expectation is not a measurement. Raised by phone-sheet.
- **What multiView does with "Add this filter to multiview" is not asserted.**
  The row appears in picking mode, fires, closes the sheet and ends picking
  mode, identically on the deployed build and on this lane's, which is enough
  to say the deferral changed nothing. Whether the filter actually became a
  multiview slot was not read, because that is the plugin's own state. Raised
  by phone-sheet.

### Multiview (multiview-support lane, 2026-09-27)

- **What multiView does with "Add this filter to multiview" is now
  asserted.** The phone-sheet row above is closed by multiview-support
  section 4.2: through the sheet, the filter becomes a slot in the queue
  (`{c: [...]}` on /scenes, `{performerId: "5"}` on a performer tab), the
  write captured by the guard. The row's other claim ("picking mode ended")
  was a tap that landed on the dock below a scrolled sheet, not the row.
- **The add button covers the studio logo's target while picking.** Home
  rows: `.refract-front-studio` 25x25 entirely; DOM card: `.studio-overlay`
  24x16 at 1440. The button is on top and works, the logo also shows on the scene
  page, and stock Stash collides the same way. Closes with a ruling on
  whether the logo link must stay reachable during picking (then the
  button, or the logo, moves). Raised by multiview-support.
- **multiView's own faults, handed to the plugin** (multiview-support
  section 5, exact code there): the inline `position = 'relative'` write on
  every `.scene-card`; no `aria-pressed` and a fixed "Add to Multiview"
  title on queued buttons. Closes when multiView ships them. Raised by
  multiview-support. Narrowed by multiview-wall: the launcher's `z-index:
  9999` and the picking toggle on range-input pages no longer show (both
  hidden at every width), and the silent filter "+" on a sort-only URL is
  now the tray's disabled door with its reason.
- **Focus rings on multiView's card buttons were not measured.** They come
  from 09's global `:focus-visible` rule. The launcher is gone and the tray
  is Refract's own (keyboard path measured by multiview-wall: Tab stays in
  the tray, Escape returns to the item); the card buttons remain unmeasured.
  Raised by multiview-support.

### Multiview tray (multiview-wall lane, 2026-09-28)

- **Removing a scene that is not on screen, and removing one filter card,
  have no multiView door.** Shown disabled with the reason ("Remove it in the
  player..."). Closes when multiView ships `window.multiView.removeAt`
  (exact code in `docs/briefs/multiview-wall/BUILD_LOG.md` section 4);
  Refract feature-detects it. Raised by multiview-wall. Measured by
  review-multiview (F3, c343c88): on `/scenes` at 1440 with the default
  random sort and a five-item wall, 0 of 5 removes are live; sorted by title
  so two queued scenes are the first cards, those two are live; filter cards
  are always disabled. The approved mock draws a live remove on every row.
  Waits on the user's ruling on the proposed `window.multiView` API;
  multiview-fixes left it alone.
- **Two side doors retire with that API.** Where the page has no multiView
  toggle (home, a scene page), "Add buttons on cards" writes multiView's
  picking preference and body class itself; "Clear the wall" with picking off
  sets the preference for one task so multiView builds the launcher whose X
  it presses. Both are multiView's own state and code paths, neither writes
  the queue, and both go when `setPicking` and `clear` exist. Raised by
  multiview-wall. Measured by review-multiview (F5, c343c88) on home: picking
  on and off through the mirror, and a clear with picking off left
  `picking: false`, no launcher and one swallowed write. Both work; Refract
  still owns a piece of plugin state (P4). Waits on the API ruling;
  multiview-fixes left it alone.
- **The notification bell's count fails the contrast the Multiview count
  was fixed for.** White on the solid accent is 1.92 to 3.96 across the eight
  presets in dark; the Multiview counts use black in dark and a per-preset
  table in light (`13_plugins`, 4.60 to 10.9). The bell
  (`02_navbar`, `.notification-badge`) still draws white. Closes when the
  bell takes the same table. Raised by multiview-wall.
- **Advanced Rating's heart takes the left edge of the card button's touch
  reach.** At 390 the point 21px left of the 26px button's centre (42px in
  from the card's right edge) lands on the round heart at `right: 40px`:
  reach 1 of 4, was 2 of 4 with the old 28px button at 6px. The heart keeps
  its own target (the multiview-support rule). Raised by multiview-wall.
- **The filter card count copies the player's filter translation.** The
  scene count under a filter card ("2,274 scenes, played at random") is asked
  with `refractMvwSceneFilter`, a copy of multiView-player's
  `buildSceneFilter` and `applySceneFilterCriterion`, so the count is the
  pool the player draws from. If the player's translation changes, the copy
  drifts. Closes when multiView exposes the translation (for example
  `window.multiView.sceneFilter(item)` in the proposed API). Raised by
  multiview-fixes.
- **A scene row whose read failed has no retry control of its own.** It says
  "Details did not load" and the read is asked again when the tray is next
  opened (one request, measured), which is the retry; 6.22 asks for a retry
  affordance and this is the quietest one. Raised by multiview-fixes.

## Inherited from Stash

Drift Refract did not introduce and does not currently own, kept here because a
reviewer finds it on a Refract surface and needs to know it was seen. These
rows are drafted for DESIGN_SYSTEM section 9, which is the drift ledger proper;
that file belongs to the foundations lane, so the rows wait here for it rather
than being written into someone else's file.

- **The settings switch's touch target is 41 to 43 by 24 to 26** (2026-09-07,
  short axis corrected 2026-09-12). Hit-tested with `elementFromPoint` at every
  pixel around the control, on a live row and an inert one, at 1440 and at 390,
  before and after settings-fixes-2's alignment change: 43 x 25, 43 x 26,
  42 x 26 and 42 x 25 across the twelve readings, the 1px spread being subpixel
  rounding of a 2.95rem by 1.72rem track. Round 3 read 41 on the short side and
  asked for the range to start there; round 4 re-hit-tested three rows at three
  widths and read **41 x 25** on Studio and Tag at 1440 and Studio at 968,
  43 x 25 and 43 x 26 on Lite mode, and 42 x 25 on all three at 390, with the
  drawn `::before` 41.30 by 24.08px at every width. polish-4 corrected the long
  axis to start at 41; round 5 hit-tested **41 x 24** at 1440 on five rows and
  41 x 25 on the same five at 390, which is the reading the `::before`'s
  24.0781px predicts at the design width, so the short axis starts at 24.
  The 44px floor is missed on the short axis at every one of them. This is Bootstrap's `custom-switch` as Stash ships it, shared with
  every Stash setting on the page, and the `::before` that paints the track is
  what receives the click (the input is `position: absolute; opacity: 0;
  z-index: -1` and is never hit). Growing it is a change to every switch in
  Stash's own settings, not to Refract's rows, which is why round 1 ruled it a
  ledger row rather than a lane's backlog. Raised by the review-settings round 1
  review, re-measured by review2-settings (N6) and review4-settings (N6), filed
  by settings-fixes-2. Revisit when the switch recipe in `08_misc_mid.css` is
  next opened. Rule 6.11.
- **The Previews drawer's 2 per cent white fill is inert in light mode**
  (2026-09-07). `.refract-suggestion-box { background: rgba(255,255,255,0.02) }`
  measures the same value in both modes, so in light the drawer is delineated by
  its border alone (the border is `var(--glass-border)` and does flip, so the
  drawer is still legible as a drawer, which is review4-settings' verdict too).
  This is one instance of section 9's "Light fill overrides" row, which says the
  26 hand-rolled light fills retire surface by surface in measured windows; the
  two new drawers are now two of those surfaces. Raised by review2-settings,
  filed by settings-fixes-2, still true at
  `docs/briefs/review4-settings/REVIEW.md`. Rule 3.2.
- **Three controls in the studio band's tab order have no accessible name, and
  the rating stars are five buttons all named `0`** (2026-09-07). Read from
  Chrome's accessibility tree over CDP (`PROBE_AX_SEL`) on `/studios/464` at
  1600: of 29 focus stops, the link, Twitter and Instagram dropdown toggles
  beside the studio name (`minimal link dropdown-toggle btn btn-primary` and its
  two siblings) announce as `button` with an empty name. They carry no text, no
  `title` and no `aria-label`. With the switch off, Stash's own header gives the
  same three toggles the same empty names and the same five `0` stars, so both
  are Stash's `ExternalLinkButtons` and `RatingSystem` as Stash names them, not
  the owned page's markup. What makes it visible on this surface is that the
  band DOES name its own icon buttons ("Add to favourites", "Mark as
  organised", where Stash's stock page gives "" and "Organized") and its own
  Stash ID link ("stashdb.org", where Stash's announces the raw UUID), so the
  page already sets a higher bar than the two controls it inherited unchanged.
  A `title` on them is a change to Stash's component. Present on every studio
  with an external link, which is most of them. Raised by the review3-studio
  review (R4), filed by studio-fixes-3, confirmed as correctly filed by
  `docs/briefs/review4-studio/REVIEW.md`. Rule 6.11.
- **Stash's tag chips announce the hierarchy divider** (2026-09-07). The
  `<span class="vertical-line">` Stash puts inside a chip holds a literal `|`.
  N7 pushed the character out of a 1px box so it is no longer drawn and a
  hairline rule is drawn in its place, but the character is still in the
  accessible name: Chrome's tree reports "Usage axis |" and "Tattooed |" on the
  owned tag page and "Usage axis|" on the theme's, so a screen reader announces
  a divider as part of the tag's name. `aria-hidden="true"` on that span would
  settle it and it is Stash's markup either way, on the theme's page as well as
  the owned one. Raised by the review3-tag-group reviewer, still true at
  `docs/briefs/review4-tag-group/REVIEW.md` and listed under what taggroup-fixes-4
  did not change. Rule 6.12.
- **Stash's `.collapse-button` carries no `aria-expanded`** (2026-09-07). The
  Custom Fields disclosure toggles correctly on both the owned tag page and the
  theme's (its values render when open and the control round-trips), and its
  accessible name and role are right ("Custom Fields", button), but its state is
  never announced. Identical on both pages, so it is Stash's control rather than
  the owned page's. Raised by the review3-tag-group reviewer, still `null` at
  every width in both modes on both pages at
  `docs/briefs/review4-tag-group/REVIEW.md`.
- **Escape does not dismiss Stash's `AlertModal`** (2026-09-07). Measured on
  the tag and group pages before and after taggroup-fixes-4's confirmation
  work: `.modal.show` stays at 1. `AlertModal` is Stash's component and takes no
  `keyboard` prop through the registry, so the owned pages cannot answer it
  without their own handler, which is what the performer page has and the studio
  page does not. Filed as a ledger row rather than a fix by
  `docs/briefs/taggroup-fixes-4/BUILD_LOG.md`.
- **A 0 x 0 focus stop inside Stash's `GridCard`.** On the owned performer
  page, tab stop 20 on performer 265 lands on a zero-sized anchor inside the
  header card. The anchor is Stash's own `GridCard` markup, so every surface
  that renders a card carries it, the grids included. Round 4 measured the
  scale of it on 257 at 1600: the owned band holds 41 focusables of which **8**
  are zero-sized, the theme's own `.detail-header` for the same performer holds
  52 of which **28** are, and the document total is 1,084 focusables and 729
  zero-sized, which is the injected scene-card popup chips. So the owned band is
  the better half of the two. Raised in review round 1, re-measured in rounds 2
  and 4 (`docs/briefs/review4-performer/REVIEW.md`); not Refract's to fix in the
  theme.

## Environment notes

This Stash's plugins and the rig, so a reviewer does not re-find them.

- **A transitioned property cannot be read in the tick that changed it, and it
  looks exactly like a cascade defeat.** filters-tab toggled `refract-lite` and
  read `getComputedStyle` in the same synchronous block: the tab's
  `backdrop-filter` read `none` (lite's rule winning) while its `background`
  read the pre-lite value, because `background` is in that element's
  `transition` list and `backdrop-filter` is not, so one property reported the
  START of a 0.15s interpolation and the other the settled value. An hour went
  into a specificity hunt that proved the lite rule matched, was `!important`
  and was (0,5,1) against the tab's (0,4,1). Injecting a synthetic
  `background: red !important` rule and reading it straight back reproduces it
  in seconds and is the cheapest way to name it. Settle 800ms after any class
  flip before reading a transitioned property, and suspect timing before
  specificity whenever the property is one the element transitions.

- **The probe's first Chrome launches after a profile sweep can report one
  unhandled `NotReadableError: Data lost due to missing file` rejection**
  (an IndexedDB message from Chrome itself: no plugin and nothing in
  refract.js uses IndexedDB). Seen on the first three shots of two smoke
  runs and gone on re-run. Rig noise, not a finding.
- **The shared `pre-guard.js` now covers `sceneMerge` and `scenesDestroy`.**
  Three lanes in a row wrote their own widening beside it because its regex
  had `sceneDestroy`, which is not a substring of `scenesDestroy`, and no
  merge arm at all. Both are in the shared file now, verified by
  scene-fixes-4, which needed no widening of its own. The widening must stay
  to MUTATION names: the review that raised it recorded a first draft with a
  bare `SavedFilter` in it, which would have stubbed the front page's
  `FindSavedFilter` QUERY and read as a write to anyone looking at the swallow
  count alone.
- **A dispatched `keydown` is not a substitute for a real key press.**
  React-Bootstrap's Dropdown ignores `new KeyboardEvent("keydown", {key:
  "Escape"})` on `document` and on `document.body`, so a run that uses one
  reads Stash's own operations menu as failing to close when the real key
  closes it. Measured on the scene panel with the owned switch off
  (scene-fixes-4 N3). Use `PROBE_KEYS`; where a sequence needs a click AFTER a
  key, `probe.js` fires `PROBE_KEYS` after `PROBE_ACTIONS`, so the follow-up
  has to be an `element.click()` inside the expression and has to be labelled
  as one.

- **`stashUserscriptLibrary7dJx1qPFork` throws twice on every scene route**
  (`data.data.findScene.performers is not iterable`, its line 898). Its fetch
  hook iterates performers on any response carrying `findScene`, and a plugin
  on this Stash queries a scene without them. Present with the owned scene
  switch off and on. Refract's own transport is XHR and is not the sender
  (refract-cards and stashScribe both query `findScene` over fetch and are the
  candidates).
- **`ScenePlayer-*.js` throws once on a scene-page-then-back round trip**
  (`Cannot read properties of null (reading 'querySelector')`,
  `assets/ScenePlayer-2nlSzi3Q.js:25`). It is Stash's own bundle, not
  Refract's: measured on `/scenes?perPage=250`, a real click into scene 202 and
  `history.back()`, with the WebGL scene grid OFF and with it ON, and both runs
  end with exactly the same three errors, the other two being the
  userscript-library pair above. Raised by review2-scenegrid, confirmed by
  scenegrid-fixes-2.
- **`stash-tv` writes `ConfigurePlugin` app-state on every page load**; the
  write guard swallows it, which is the "swallowed: 1" every smoke run reports.
- **`[refract-fs] registered on FrontPage` is a lane's dev plugin, not a shipped
  file.** review5-scene found the pair `[refract-fs] registered on FrontPage` and
  `[refract-fs] registered on FilteredRecommendationRow` on every scene load,
  beside the `[refract-front]` pair, and read it as two names registering on the
  same two components on every route. Traced on 2026-09-12: the string
  `refract-fs` appears in exactly one file under
  `C:\Users\ethork\.stash\plugins\`, and it is
  `refract-zzz-fship-dev/refract-front.js`, the `front-ship` lane's dev build. It
  is in **no** deployed file: not in `refract/refract.js` and not in
  `refract/pages-front/dist/refract-front.js`. The duplicate registration on the
  home page's two patch points is the dev plugin loading beside the theme's own
  copy of the same bundle, which is the row above about dev plugins, and it goes
  when the overseer clears them. The condition the ruling set for this row (the
  name being gone from the plugin list) is **not** met at the time of writing:
  the dev plugin is still installed. Confirmed by polish-ship.
- **Lanes' dev plugins load beside the theme on every probe run, and one of
  them was not inert.** settings-fixes-2 found six on 2026-09-07
  (`refract-studio-dev`, `aaa-refract-studio-dev-css`, `refract-scenefix2-dev`,
  `refract-zz-ff2-dev`, `refract-perffix2-dev`, `refract-gridfix3-dev`), none of
  whose stylesheets matched `#refract-settings-section`, so the settings panel
  was measurable with them present. `refract-studio-dev/dev-seed.js` set
  `refract.ownStudioPage = "1"` when the key was unset, so every browser that
  loaded this Stash had the owned studio page on and every settings write
  carried that key; nothing reached the server (53 `refract.*` keys, no `own*`
  or `webgl*` key) because the guard swallows the write, but a real browser
  would have sent it. `docs/briefs/review4-settings/REVIEW.md` is the later
  reading: those six are gone, `refract.ownStudioPage` is unset on a cold load,
  and **two remain from the scene lane** (`refract-scenefix3-dev` and
  `aaa-refract-scenefix3-dev-css`), neither of which styles the panel nor
  writes a settings key. review5-settings then read the directory empty.
  **The count is not monotonic and a reading goes stale in hours**: on
  2026-09-12, with the round-5 ship lanes running, the directory holds five JS
  dev plugins again (`refract-zz-perfinv-dev`, `refract-zzz-fship-dev`,
  `refract-zzzz-egship-dev`, `refract-zzzzz-gridship-dev`,
  `refract-zzzzzz-sgship-dev`) plus two CSS halves (`aa-perfinv-css-dev`,
  `aa-egship-css-dev`). Read from the manifests: none of the seven lists
  `refract.js` or any theme stylesheet, so each can only take its own bundle's
  patch point or win ties for its own bundle's sheet, and none reaches the
  settings panel or a theme stylesheet. **The overseer must clear all of them at
  release and must re-read the directory at that moment rather than trusting
  any count in this file.** Confirmed by polish-ship.
  The **`refract-cards` half of this row closes.** It is installed, it is the
  known card-conflict plugin, and review5-settings measured it inert with
  respect to the settings panel: no match for `refract-settings-section`,
  `plugin-refract-`, `refract-setting-` or `refract-accent-` in its JS or its
  CSS, and the only keys it names are `refract.apiKey`,
  `refract.ratingSystemType` and five `refractCards.*`, none of the nine. It is
  a card-conflict note, not a measurement hazard.
- **The probe does not clean up after itself, and it filled `C:` mid-campaign.**
  `probe.js` leaves a `refract-probe-<pid>` Chrome profile in `%TEMP%` on every
  run, about 60 MB each. polish-4 found 4,788 of them with the drive at zero
  bytes free and recovered 95 GB; front-fixes-4 found 4,825 and recovered 305 GB
  by removing the ones whose pid is dead and whose mtime is over an hour old,
  leaving 325 recent or live ones alone. The first symptom was a measurement
  rather than an error: a width sweep read row 0 as "nothing matched" on three
  of five widths. This will happen again until the harness deletes its own
  profile on exit. Raised by `docs/briefs/polish-4/BUILD_LOG.md` and
  `docs/briefs/front-fixes-4/BUILD_LOG.md`.
- **A new dev plugin needs `mutation { reloadPlugins }` before its first run**,
  or Stash does not serve it. Raised by
  `docs/briefs/front-fixes-4/BUILD_LOG.md`.
- **The probe's `mobile: true` is NOT touch emulation, and the note above
  overstates it.** Measured by phone-sheet at 390 with the probe's default
  emulation on: `matchMedia("(pointer: coarse)")` reads `false` and
  `matchMedia("(hover: none)")` reads `false`. What
  `Emulation.setDeviceMetricsOverride` with `mobile: true` does give is the
  mobile viewport and overlay scrollbars, and those are what the scrollbar half
  of the note above measured. Anything that gates on the pointer media features
  needs `Emulation.setTouchEmulationEnabled` as well, which no lane's probe
  sends. For the overseer, with the `PROBE_NO_MOBILE` row above.
- **A whole-`refract.js` change cannot be measured by a JS dev plugin.**
  `refract.js` is one IIFE with no "already loaded" guard, so a dev plugin
  carrying a second copy runs the entire theme twice, and a prescript cannot
  stand the deployed copy down because Stash's plugin scripts are
  parser-inserted and have already executed before any observer callback runs.
  The stand-in-prescript recipe from `docs/briefs/empty-card/BUILD_LOG.md` only
  reaches a change that does not need the IIFE's own closure state. phone-sheet
  measured through a substituting proxy instead
  (`docs/briefs/phone-sheet/BUILD_LOG.md` section 3): a second local proxy in
  front of the authproxy that serves `/plugin/refract/javascript` and
  `/plugin/refract/css` from the lane's worktree, verified by diffing the
  served stylesheet against the deployed one and by asserting the fix's own
  strings from inside the page. Worth promoting into `tools/measure/` if a
  second lane needs it. For the overseer.
- **A tap on the phone toolbar-dropdown scrim's own centre is a tap on the
  menu.** The scrim is `inset: 0`, so its centre is the viewport centre, which
  is exactly where `12_mobile.css` puts the open modal. A `clickSel` on the
  scrim to dismiss a menu instead activates whatever row is under the middle of
  it; one phone-sheet run applied a saved filter that way and the rest of that
  run measured a different list. Dismiss with a real click above the modal
  instead: (195, 8) at 390 and (215, 8) at 430 are over the scrim and clear of
  every menu measured.

## Closed

One line each, with the lane that closed it and the round.

- **The phone's Multiview slot came and went by route while the wall was
  empty** (multiview-wall; review-multiview F4). Closed by phone-multiview,
  2026-10-01, on the author's ruling: the dock has no Multiview slot at any
  width; multiview lives in a section at the top of the More sheet. Measured
  at 390, 600 and 820, empty and five-item walls, ten route visits each: five
  slots on every route (390: 65 wide at 33, 98, 163, 227, 292), where the
  before build switched between five and six
  (`docs/briefs/phone-multiview/BUILD_LOG.md`).
- **The phone "Sort and view" sheet has no filter row** (review-filters F5).
  Closed by ruling, 2026-10-01, recorded by phone-multiview: the author meant
  sort, not filter ("clicking change for the filter section in the menu it just
  dismisses the menu" was the Sort by row's Change, which phone-sheet fixed).
  No Filters row is added to the sheet; filters on a phone stay on the
  toolbar's funnel (Stash's Edit Filter dialog) and the Filters edge tab.
- **The reveal control's hover was a no-op in `pages/` and `pages-studio/`.**
  Closed on all four controls by studio-fixes-3, round 3
  (`docs/briefs/studio-fixes-3/BUILD_LOG.md`): the studio controls went 11.36 at
  rest to 3.92 on hover and now read 10.12 in light and 6.70 in dark under the
  house glaze, carried as a 4px spread shadow because they are `padding: 0`;
  re-measured in round 4 at 11.20 to 9.98 in light and 7.35 to 6.62 in dark on
  the performer control (`docs/briefs/review4-performer/REVIEW.md` F2).
- **The owned studio band answered reduced transparency at 0.12 where every
  other band answers 0.35.** Closed by studio-fixes-4, round 4
  (`docs/briefs/studio-fixes-4/BUILD_LOG.md`): `.refract-sr-blur` goes 0.12 to
  0.35, channel spread over the 14px wash strip 4.3, 3.5, 2.5 to 11.7, 9.2, 2.5
  in dark and 2.2, 2.9, 4.3 to 2.1, 3.7, 11.9 in light, band box
  `[27, 76.8, 1546, 418.4]` identical. The theme's banded entity head still
  answers the same query by removing the layer entirely
  (`18_entity_pages.css`), which is a different shape of answer and a
  foundations question.
- **The rig additions the reviewers wrote privately** (PROBE_HOVER, PROBE_MEDIA,
  autoplay, `Storage.prototype` seeding, the two-dev-plugin recipe and
  `PROBE_CLICKS`). Closed by studio-fixes-4, round 4
  (`docs/briefs/studio-fixes-4/BUILD_LOG.md`): `tools/measure/probe.js` carries
  `PROBE_CLICKS` at line 352 (a real press and release at each point in turn,
  900ms apart, immediately before `PROBE_ACTIONS` and `PROBE_KEYS`), and that
  lane proved both confirmations through it. Newer asks are the open rig row
  above.
- **Gallery and group rating banners were not drawn on the canvas.** Closed by
  entitygrids-fixes-2, round 2
  (`docs/briefs/entitygrids-fixes-2/BUILD_LOG.md`): drawn, at 3.60 and 6.59 mean
  absolute difference against the DOM's own badge on the clean fixture.
- **The theme's gallery and group rating badge sat at `left: -48px`,
  `rotate(-36deg)` and 0.396 / 0.347 of it on screen.** Closed by theme-polish-2,
  round 2 (`docs/briefs/theme-polish-2/BUILD_LOG.md`): six selectors added to
  the position rule in `03_cards.css` take it to 6.3px / 6.3px, no rotation,
  56 x 56, fully visible, which is the rated studio card's reading exactly.
- **The entity grids' 40px bleed is enough for what those five cards draw.**
  Closed by entitygrids-fixes-2, round 2, and confirmed independently by the
  review2 lane: the band above row one matches the DOM to 0.19 grey levels, max
  2, the wrapper tracks scroll rather than sitting at a fixed offset, and no
  tier selector in `03_cards.css` reaches a studio, tag, group, gallery or image
  card, so there is no halo to clear.
- **The entity grid's chip glyphs are the theme's own, not Stash's, and that is
  deliberate.** Closed by entitygrids-fixes-2, round 2:
  `refractifyCardPopoverIcons` in refract.js rewrites eight of the ten
  count-row icons in place with the navbar glyphs, so the canvas draws those
  eight and FontAwesome only for the two the theme leaves alone. If that swap is
  ever removed, `icons.ts` has to follow it.
- **A gallery or image card's studio overlay flipped its ink with the mode.**
  Closed by theme-polish-2, round 2: the 3.1 rule 4 carve-out in
  `04_filters.css` named `.scene-card` and is now scoped to `.grid-card`, which
  names all three of Stash's `StudioOverlay` call sites, with an opaque ink and
  a four-layer halo taking the glyph box's 95th-to-5th luminance spread from a
  floor of 1.60 to 4.70 over 22 covers in both modes. The canvas half closed by
  entitygrids-fixes-3, round 3 (R1): over sixteen covers the canvas's spread
  floor moves 1.59 to 5.14 against the DOM's 4.83. Two things worth carrying: a
  `text-shadow` list is independent casts from the original glyph and NOT a
  chain, and `opacity` on the container is a GROUP alpha, so four passes each at
  0.75 stack to 0.988 of black at the glyph core and the passes have to go into
  their own bitmap.
- **The entity grid's hover glow was one blur where the CSS is three accent
  shadows with spread.** Closed by entitygrids-fixes-3, round 3: the bake was a
  bitmap exactly the size of the card so every pixel of glow fell outside it and
  was discarded; padded by 108 now, each layer cast from its own rounded rect
  inflated by its spread and cut back to outside the border box, canvas
  14.05 / 14.29 / 14.08 / 14.38 before and 30.38 / 25.60 / 25.36 / 25.55 after
  against the DOM's 30.84 / 26.48 / 26.17 / 25.78. The order is the part worth
  carrying: a box-shadow list paints back to front, so `var(--shadow-2xl)`,
  written FIRST in `.grid-card:hover`, lands ON TOP of the accent layers. Its
  two residuals are open above.
- **The hit layer did not follow the card's hover transform.** Closed on all
  three grids in round 4: `grid-entities/` by entitygrids-fixes-4 (worst drawn
  edge against its own target 6.80 to 0.71, the O chip's 2.88px of unclickable
  drawn width to 0.00), `grid-scenes/` by scenegrid-fixes-4 (worst 2.09 to 1.18
  at 1440 and 2.03 to 1.10 at 390), `grid/` by grid-fixes-5 (hovered edge
  offsets 5.71 and 4.90 to 0.25 and minus 0.56 at 1440, every target within
  0.21px of the theme's). The 2px lift is gone from the two grids that had it
  and never existed on `grid/`. Its one residual, the floating tier's per-frame
  transform, is open above.
- **The scene grid's hover was bound to the hit rect, so every control that is
  a sibling of the hit turned the card's hover off.** Closed by
  scenegrid-fixes-4, round 4: bound to the card HOST now, so the browser
  computes the union and a control a third-party plugin appends later is covered
  too; the 28px checkbox box reads 79.6 mean in all three hovered approaches
  against the theme's, where before the pointer on the control gave back the
  resting 152.3. `grid/` already keeps an explicit Set for the same reason
  (grid-fixes-2 finding 3). Whether `grid-entities/` has the same shape is open
  above.
- **`prefers-reduced-transparency` was unanswered in `grid-scenes/`.** Closed by
  scenegrid-fixes-4, round 4: the config signature could not carry the mode, so
  the canvas could not respond to it even in principle; it carries it now and
  the untiered plate goes opaque, with the rim ring responding 0.000 to 2.150
  against the theme's 1.318. `pages-front/` and `grid-entities/` are open above.
- **The canvas grids froze the tier halo at alpha 0.86 under reduced motion.**
  Closed by polish-3 and grid-fixes-4, rounds 3 and 4, and re-measured by
  `docs/briefs/review4-grid/REVIEW.md` R2: the gutter beside the Legendary card
  reads 12.70 mean against the theme's 10.25 where the before was 164.69, and
  two settled frames are pixel identical over 1,440,000 pixels.
- **The theme's own home carousel navigated on a mouse drag.** Closed by
  theme-polish-2, round 2. Two causes, and the second is the one the symptom
  hides: nothing prevented the native HTML5 link drag, so the gesture was a link
  drag and the release was an ordinary click; and slick's own swipe is
  page-quantised, so with Stash's `slidesToScroll: 3` at 1440 a 360px drag
  reached `swipeEnd` past `minSwipe` and still called `slideHandler(0)`, because
  `checkNavigable` snaps a one-slide swipe back to 0. The row rubber-banded and
  the release opened a card, and not the one that was pressed (`/scenes/199138`
  pressed, `/scenes/199123` opened). `initSlickDragToScroll` in refract.js now
  keeps the moves from reaching slick, swallows the click a drag ends with, and
  advances one page through the same arrow the wheel handler uses. The fault was
  width-dependent: at 390 Stash sets `slidesToScroll: 1` and the drag already
  worked, which is why it survived so long.
- **The reduced-motion favourite mark on canvas cards.** Ruled rather than
  measured: both canvas surfaces (performer grid, home rows) show the heart at
  rest for a favourite under reduced motion where the DOM card keeps a static
  vignette, and the heart at rest is the house answer for canvas; the DOM card
  is unchanged. Where the static hearts land is still open above.
- **`08_misc_mid.css`'s `.details-edit .btn.btn-secondary` hover ink was
  `#fff !important` with no light arm**, so every secondary button in that row
  on Stash's own edit forms went white on a pale ground on hover in light mode.
  Closed theme-wide by polish-4 item 9, round 4
  (`docs/briefs/polish-4/BUILD_LOG.md`): the hover takes `var(--text)` at
  (0,7,1) against `08_misc_mid.css:1363`'s (0,6,1) and goes **1.00:1 to 16.48:1**
  in light across purple, yellow and blue, dark unchanged at 14.08:1, button box
  identical. The same pass took Stash's edit-form Save button from 1.57:1 to
  **5.87:1** in light on an unchanged box. Raised by the studio-fixes-3 lane;
  studio-fixes-4's log still lists both as open theme rows, and that is stale,
  because polish-4 landed sixteen minutes earlier.
- **The two keyboard divergences on the owned pages**, accepted as unstated in
  the UI. Closed by ruling rather than by measurement: review3-settings R5 ruled
  that the Previews intro must not claim flat parity, and polish-3 rewrote it to
  say only what does carry over ("The rating and edit keys work on these pages
  too"), round 3 (`docs/briefs/polish-3/BUILD_LOG.md` section 5). The two
  divergences themselves are from `docs/briefs/rating-keybinds/BUILD_LOG.md`: on
  an owned page `e` means edit this entity, so a tab list's own "edit selected"
  `e` is dead there, and no key fires while a modal is open, where Stash leaves
  `e`, `d d` and the rating sequence live under a Bootstrap modal.
- **`.refract-accent-swatch` was under the 44px touch floor.** Closed by
  polish-3, round 3: it is Refract's own element at Refract's own size, and it
  now measures 44 to 45 on both axes for all nine, against 30 x 30 before. Split
  out of the Bootstrap switch row, which is Stash's and stays open above.
- **Lite mode did not strip `backdrop-filter` from the playing card's four
  performer stat badges.** Closed by polish-4, round 4:
  `16_playing_card.css:536` set the blur `!important` at (0,4,1) against
  `15_lite.css:24`'s universal `!important` at (0,2,1), so between two
  `!important` declarations specificity decided and the card rule won whatever
  the load order was. Measured with the class held at boot rather than toggled:
  4 blurred elements in the settings section and 156 across 40 performer cards
  on `/performers`, all of them `.stash-perf-rating`, `.stash-perf-age`,
  `.stash-perf-ocount` and `.stash-perf-scenes` at `blur(6px)` over a
  transparent background; the lite sheet names those badges with `.refract-lite`
  in the same chain, (0,5,1), and the settings cell reads 0. It was theme-wide,
  not a settings bug. Raised by review4-settings N2. Rule P5 and 10.3.
- **The card customiser's preview cards kept their own links in the tab
  order.** Closed by polish-4, round 4: a real Tab walk of 30 presses takes
  stops inside `.refract-preview-cards` from 6 to 0, of which links out of
  Settings go 5 to 0, and as many as forty-five when the rolled card carried a
  tag row. Every focusable inside takes `tabindex="-1"`, kept current by a
  `MutationObserver` because the cards, the injected performer circles and the
  plugin's button arrive over several ticks. No `aria-hidden`: the scene title
  and the performer name are how a reader knows what the preview is showing.
  Raised by review4-settings N5. Rule 10.3 and P6.
- **The customiser's kind tabs were a tablist with no `aria-controls`, no
  `tabpanel` and no arrow keys.** Closed by polish-4, round 4: the stage is the
  tabpanel, both tabs name it, `tabIndex` goes 0 and 0 to 0 and -1 so the group
  costs one tab stop rather than two, and ArrowLeft and ArrowRight move
  selection and focus together with a wrap at each end, verified with real key
  presses. Raised by review4-settings N6. Rule 6.23, 6.6 and 10.3.
- **The accent row's ninth button, the light/dark toggle, was outside round 3's
  fix.** Closed by polish-4, round 4: it carries `aria-pressed` and the row's
  help, and Chrome's tree reports `pressed` false in dark and true in light,
  tracking `.is-active` in both directions. Raised by review4-settings N1. Rule
  6.6 and 10.3.

### filter-sidebar lane, 2026-09-16

- **The filter sidebar's toggle is not in the toolbar pill above 900, and a
  ruling was wanted. CLOSED by filters-tab** (2026-09-16,
  `docs/briefs/filters-tab/BUILD_LOG.md`): the author ruled by designing. The
  toggle is neither in the pill nor a round button at the gutter; it is a
  vertical edge tab reading Filters, welded to the window edge, lifted whole
  from `13_plugins.css`'s `.tag-sidebar__toggle`. Measured `0, 86.5, 18.9 x 66`
  closed and `262, 84.6, 18.9 x 66` open, identical on all seven list routes in
  both modes at six widths. The proxy-inside-the-pill alternative is not needed
  and is not taken.
- **Stash's sidebar toggle carries no `aria-pressed` and no `aria-expanded`.
  CLOSED by filters-tab** (2026-09-16): `mirrorSidebarExpanded()` in
  `refract.js`, twelve lines, registered in the consolidated watcher, mirrors
  `.sidebar-pane`'s `hide-sidebar` onto the button as `aria-expanded`, which is
  exactly what this row recommended. It reads a fact Stash already holds in the
  DOM (P4), and the equality guard stops the write feeding itself another pass.
  Measured `false` closed and `true` open at six widths in both modes across
  fourteen sweeps. `node --check` and `tools/lint/run.sh` exit 0.
- **Escape does nothing while focus is in the sidebar's search field.** Stash
  binds Mousetrap `esc` to close the sidebar at every width, and Stash also
  focuses the search field the moment the sidebar opens, so the very first
  Escape after opening is swallowed by Mousetrap's default `stopCallback`, which
  ignores keys inside an `INPUT`. Verified both ways: Escape with focus in the
  field leaves the panel open, Escape after a blur closes it. This is stock
  Stash, not the theme, and the handle and the outside click (below 767) are the
  other ways out. **Recommendation:** leave it, and raise it upstream if it
  annoys; a theme fix would mean binding a key, which is owning behaviour. Rule
  P4 and P6.
- **Below 768 the open sheet overlays the list toolbar row.** The floating
  navbar is retired there and the toolbar's own y is not a fixed number (23 at
  390, 64.8 at 617), so no single expression clears it at both. The sheet starts
  at the page's own 12px top padding, which is where Stash puts it below 576
  anyway, and the handle inside the sheet is the way out.
  **Recommendation:** leave it. The alternative is a JS-measured offset for a
  surface that is already a modal overlay at that width. Rule P5.
- **`15_lite.css`'s four older pins are dark slabs in light-plus-lite.**
  `nav.top-nav.navbar`, `.refract-mobile-drawer`,
  `.filtered-list-toolbar::before`, `.pagination` and `.detail-header` are pinned
  `rgb(35, 35, 35)`, a fixed dark that cannot flip, so with light and lite both
  on they are dark plates on a white page. This lane's own pins use
  `rgba(var(--surface-rgb), 0.96)` and flip correctly, which is what made the
  difference visible. Not this lane's surfaces to change.
  **Recommendation:** a foundations pass re-points those five to the surface
  family and measures light-plus-lite, per 3.2's "near-opaque overlays use the
  surface family". Rule 3.2 and P5.
- **The filter sheet's handle is 33.6px above 900, not 44px. CLOSED by
  filters-tab** (2026-09-16): there is no round handle any more, and the size
  question goes with it. What replaces it is a new question about the edge tab's
  short axis, in the filters-tab rows below. The same lane corrected this row's
  sticky derivation while it was there: `calc(var(--nav-btn-size) + 2.4rem)`
  assumed a sticky offset clamps the MARGIN box, and **Chrome clamps the border
  box**, so the round handle sat 2.8px above the toolbar whenever the page was
  scrolled. Measured with real wheel events: handle 67.2 against the toolbar's
  70.0. The tab takes the toolbar's own `+ 2.6rem` and both read 70.0 stuck and
  86.5 resting.

### filters-tab lane, 2026-09-16

- **The filters tab's short axis is 18.9px on a coarse pointer, under both
  floors.** The edge tab measures 18.9 x 66 at every width. Its long axis clears
  by 22px the 44px touch floor `12_mobile.css` sets for the list tier; its short
  axis is under that and under WCAG 2.2 AA's 24 x 24 as well. This is a listed
  exemption with its reason (3.9), not an oversight: an edge tab whose brief is
  minimal protrusion onto the screen cannot be 44px wide, and taking the
  horizontal padding from 0.28rem to 0.5rem to clear 24 would put the tab at
  25.1px and overlap the narrow toolbar's pill by 2.6px, so the toolbar would
  have to move as well. The alternative is the `performer-narrow-fixes` 44px
  pill in the toolbar row, which the author rejected by name.
  **Recommendation: keep the tab.** Revisit only with a real tap test on a
  phone; if it misses, the answer is a wider tab below 900 plus a toolbar inset,
  measured together. Rule 6.11 and 3.9.
- **The filters tab's travel between states does not tween. CLOSED by
  tab-travel** (2026-09-17, `docs/briefs/tab-travel/BUILD_LOG.md`): the author
  saw it and called the tab "disconnected and floating in the middle of the
  screen". Measured per animation frame at 1440 on the build before that lane,
  the sheet's right edge and the tab's left were 250px apart on the first frame
  of the open, 122.8 at 78ms and 43.9 at 119ms. The tab is now `position:
  sticky` in BOTH states and travels on `margin-left`, `margin-top` and `top`,
  all interpolable, at the sheet's own `var(--dur-enter) var(--ease-glide)`:
  worst separation 1.02px at every frame of both travels at 1440 and 617, where
  1px of that is the deliberate overlap. Two things this row could not know.
  The reason for `fixed` was the 271px reserve, and `sheet-float` deleted it,
  so the container no longer moves and the tab can be placed from it. And a
  sticky box renders at `max(flow position, top)`, so an open `top` on the
  sheet's line pins the tab there at every scroll position exactly as `fixed`
  did: measured 16px below the sheet's top in all forty scrolled-open states.
  The row's own paper alternative was the wrong one, because it kept the
  closed-state `top`. Rule 3.7.
- **The filters tab is flush to the window on list routes, and inset by the page
  gutter elsewhere.** `margin-left: -12px` is the page gutter, and the toggle's
  container sits at `.sidebar-pane-content`'s left edge, which on a list route
  IS the gutter, so the tab lands at x 0. On a detail page's list tab (a
  performer's Scenes tab) the pane content is inset further, so the tab lands at
  that inset minus 12 rather than at 0. Measured on the seven list routes only,
  which is what the brief covers. **Recommendation:** measure a detail page's
  list tab and, if the inset is a stable number, add one scoped rule with the
  measurement in its comment; CSS cannot derive a container's own offset. Rule
  3.6.
- **The filters tab's accessible name arrives uppercase.** Chrome computes the
  name from generated content AFTER `text-transform`, so the tree reports
  `FILTERS` rather than `Filters`. Stash's `title` survives as the description,
  so the announcement is FILTERS, button, Toggle sidebar. Some screen readers
  spell an all-caps token letter by letter. CSS cannot supply a cased name, and
  an `aria-label` written from `refract.js` would be the theme owning the label
  rather than mirroring state, which is a different thing from the
  `aria-expanded` mirror this lane shipped. **Recommendation:** leave unless a
  reader is heard spelling it; the eyebrow treatment (6.13) is the same
  everywhere in the theme and this is the first place it lands in an accessible
  name. Rule 6.21 and 10.3.
- **Open, the filters tab loses its accent tint in lite and under reduced
  transparency.** The round handle sat INSIDE the sheet's top-right corner, on
  the sheet's own opaque fill, so a 0.12 accent tint with no blur had nothing to
  read as a film over; the edge tab rides the sheet's OUTER edge with the card
  grid behind it, so it does. Both conditions pin it to the same opaque surface
  as the closed tab (measured `rgba(20,20,24,0.96)` in lite and
  `rgba(20,20,24,0.97)` under the query, white in light), and the accent rim and
  the accent ink carry the open state instead. An opaque composite of the tint
  over the surface would keep the hue (`color-mix`, or a flat gradient layer
  over a colour), at the cost of a construction the theme does not use anywhere
  else. **Recommendation: leave it**, and revisit if a foundations pass gives
  the theme a composited-tint idiom. Rule 3.2 and P5.

### sheet-float lane, 2026-09-16

- **Below Stash's 767px the open filter sidebar lies over the left column of
  cards. CLOSED by sheet-float** (2026-09-16,
  `docs/briefs/sheet-float/BUILD_LOG.md`): the author ruled that the panel
  floats above everything else at EVERY width, so the row is no longer a
  narrow-width exception but the design. Both of Stash's reservations are
  cancelled (`margin-left` at 768 and up, `padding-left: 0.5rem` in both
  states), and the grid root's rect, its `clientWidth` and the canvas's
  `clientWidth` are identical open and closed on all six list routes in both
  modes at six widths. What the row raised as a gap, an overlay with no way
  out, is answered by the Filters tab riding the sheet's outer edge and by the
  outside-click dismissal below.
- **Below 768 the open sheet overlays the list toolbar row. CLOSED by
  sheet-float** (2026-09-16): the same ruling extends it to 900 and below,
  which is every width where the toolbar row starts at the page gutter.
  Measured overlap 239.5px wide at 900, 807, 617 and 390, and zero at 1100 and
  1440 where the pill is `fit-content` with auto margins. The alternative,
  dropping the sheet below the toolbar, needs a third top line (the toolbar's
  own y is 64.8 at 900 and 807 and 23 at 617 and 390) and costs 40px of sheet
  height on the shortest screens. P6 holds because the covered search field's
  twin is the sheet's own, and `elementFromPoint` at the toolbar's left edge
  returns a control INSIDE the sheet at all four widths.
- **With the sheet open, the first click on a toolbar control dismisses and
  does not activate.** That is the light-dismiss trade the brief asked for: the
  dismissing gesture is cancelled at `pointerdown` in the capture phase so a
  click on a card cannot both close the sheet and open the performer (measured:
  without the cancel, one press at 617 went from `/performers` to
  `/performers/1426/scenes`). The same cancel makes the first click on the
  Filter button, the sort menu or the view switch a dismissal only, so those
  need a second click while the sheet is open. Every other floating panel in
  the theme behaves this way and so do platform menus.
  **Recommendation: keep it.** The alternative is dismiss-and-activate, which
  the brief ruled out by name. Rule P6.
- **The outside-click dismissal now runs at every width, including where Stash
  has its own.** It was gated to 768 and up at first, on the reading that
  `useOnOutsideClick` covers 767 and below. Stash's closes on `mousedown` and
  does not cancel the gesture, so the cancel had to exist at every width, and a
  capture-phase swallow of `mousedown` suppresses Stash's own document listener
  anyway, so ours has to do the close too. It closes by clicking Stash's own
  toggle, so Stash still owns the state (P4). Where the two differ, it is
  because the KEEP list is wider than Stash's single
  `ignore-sidebar-outside-click`: a click inside a portalled menu, a modal, a
  popover or a tooltip no longer dismisses the sheet.
  **Recommendation: leave it**, and re-measure if Stash changes `Sidebar.tsx`.
  Rule P4 and P6.
- **The react-select portal guard is reasoned, not exercised.** The KEEP list
  carries `.react-select__menu`, `.react-select__menu-portal` and
  `.saved-filter-list-menu` because Stash passes
  `menuPortalTarget={document.body}` in `CriterionEditor`, `LabeledIdFilter`
  and `HierarchicalLabelValueFilter` and portals `SavedFilterList`'s menu. The
  sidebar in this build renders none of them: 6 sections and 0 `react-select`
  controls on `/performers`, 11 sections and 0 on `/scenes`, 0 portals on
  either. Stash's portalled selects live in the criteria MODAL, which KEEP
  covers as `.modal`. The guard was verified by matching KEEP against a real
  portal container appended to the live document, not by clicking a live menu.
  **Recommendation:** re-measure this first if a future Stash puts a portalled
  select in the sidebar itself. Rule 10.1.
- **The sheet's top line is 3.8px below the toolbar's at 768 to 900.** The
  sheet takes the desktop expression (`--nav-btn-size + 2.5rem`, 68.6) while
  the toolbar in that band is on the narrow tier at y 64.8. It was invisible
  while the sheet reserved a column; now the sheet lies over the toolbar there,
  so the two lines are adjacent. This lane did not touch it, because the brief
  said to keep the sheet's top line as the `filter-sidebar` lane left it.
  **Recommendation:** fold it into whichever lane next owns the 768-to-900
  toolbar tier, as one `12_mobile.css` partner measured against both. Rule 3.6.
- **The WebGL canvas is absent on `/performers` and `/scenes` in light mode
  under the light prescript.** `canvasW` reads null there while `/studios`,
  `/tags`, `/galleries` and `/images` keep theirs in the same runs. The grid
  root's rect is identical open and closed regardless, so this lane's result
  stands, but it means a light-mode run measures the DOM card path on those two
  routes rather than the grid. Not this lane's surface.
  **Recommendation:** the grid lanes or a harness pass should establish whether
  it is the bundles or `entity/pre-light.js`. Rule 10.1.
- **A `document.styleSheets` walk that recurses on `cssRules` reads 161 rules
  where there are 10,770.** Since CSS nesting, Chrome gives every
  `CSSStyleRule` a (usually empty) `cssRules`, so
  `if (r.cssRules) { recurse; continue; }` skips every style rule in the
  document while reporting all 18 sheets walked and no error. Test
  `selectorText` BEFORE recursing. This is 10.1's "a probe that returns nothing
  is broken until proven otherwise" with a new cause, and it is worth a line in
  the bible's harness notes because every lane that neutralises a deleted
  declaration uses this walk.
  **Recommendation:** foundations adds the calibration figure (about 9,300 to
  10,800 rules across 17 or 18 sheets on this app) beside the existing one.
  Rule 10.1.

### tab-travel lane, 2026-09-17

- **The open filters tab is pinned by 0.8px of headroom at 1440 and 1100.** The
  tab is sticky in both states and its open position comes from the sticky
  clamp, which renders the box at `max(its flow position, its own top)`. That
  binds only while the flow position is above the line. Measured on this build,
  the toggle's container has its top at 83.8 above 900 against an open line of
  84.6, so the margin is 0.8px; at 900, 807 and 617 it is 23.8px and below 768
  the negative top margin in `12_mobile.css` makes it 7.2px at 617 and 49px at
  390. The two numbers are independent: 83.8 is the page's own top padding and
  84.6 is the floating navbar's expression plus the sheet's 16px radius
  clearance. If a foundations pass moves the page's top padding down by more
  than 0.8px, the open tab silently stops being pinned and rides the flow
  position instead, which would put it below the sheet's line by the
  difference and would look like a rounding error rather than a broken rule.
  A negative open `margin-top` above 768 would buy headroom, at the price of a
  non-monotonic vertical travel (the rendered y is a max of two moving numbers,
  so the tab dips below its destination and comes back: 9.3px at 1440 with
  -16px). **Recommendation:** leave it, and add the container's top to whatever
  the page-padding change measures. A `12_mobile.css`-style partner with a
  negative margin is the fix if it ever moves. Rule 3.6 and 10.1.
- **The `aria-expanded` mirror does not fire in the deployed theme.** Measured
  at 1440 on `/performers` with this lane's dev sheet on and again with it
  disabled: the toggle reads `aria-expanded="false"` while the sheet is OPEN,
  in both. `mirrorSidebarExpanded()` is in the deployed `refract.js` and is
  correct; the consolidated watcher that drives it observes
  `{ childList: true, subtree: true }` with no `attributes`, and opening the
  sheet only toggles a CLASS on `.sidebar-pane`, so nothing schedules a pass.
  The `filters-tab` lane measured the mirror working because its dev plugin
  shipped the function with its OWN observer; the theme's copy has never run on
  a sidebar toggle. This is the dev-plugin trap in the lane template ("a
  hand-over looks exactly like a hand-over that did not happen") in a new
  shape: a JS dev plugin can make a function work that the theme's copy cannot.
  **Recommendation:** not a drive-by fix. Adding `attributes: true` to the
  consolidated watcher makes every class change in the document schedule a full
  `runAll()`, which on the 270-card home page is the `:has()` churn CLAUDE.md
  already warns about. The cheap answer is a second, narrow observer scoped to
  `.sidebar-pane` with `attributeFilter: ["class"]`, measured against the
  observer-handler-time probe. Rule 6.11 and 10.3.
- **The closed filters tab loses its own shadow while it holds focus.**
  `09_buttons.css` sets `box-shadow: none !important` on
  `:is(.btn-secondary, .btn-light, .btn-dark, .btn-link, .btn.minimal):focus` at
  (0,5,1) under a tripled body, and Stash's toggle carries `minimal`. So after a
  pointer click that CLOSES the sheet, the tab keeps focus and its directional
  `4px 0 16px` shadow is gone until focus moves. Measured on the build before
  this lane as well as after, at every width: first read of a never-clicked tab
  has the shadow, every read after a click has `none`. The open tab is not
  affected, because Stash moves focus into the sheet's search field on open.
  **Recommendation:** the rule is doing its job (it kills Bootstrap's blue-grey
  ring) and the tab is the one member of that family with a shadow of its own.
  Either scope the null to `box-shadow: 0 0 0 0` on the ring only, or name the
  tab as an exception beside it. Whichever lane next owns `09_buttons.css`.
  Rule 6.6.
- **The open filters tab gives no hover feedback.** The `:hover` rule and the
  open rule are both (0,5,1) and the open rule is later in `04_filters.css`, so
  it wins and an open tab under the cursor does not change. That was already
  true, with both fills set to `--accent-tint`; this lane changed the open fill
  to the sheet's surface with the tint composited over it, so the absence is now
  a visible difference rather than a coincidence of equal values.
  **Recommendation:** an `:not(:hover)` on the open rule's background, or an
  open-and-hover rule that lifts the tint one step, measured for the 4.5:1 floor
  on the word. Small enough to fold into the next lane that opens this block.
  Rule 6.5.
- **The owned performer band's alias run is sized by the action row, and the
  action row is an extension point.** The head grid is
  `auto auto minmax(0, 1fr) auto` with the action row in track 4, and
  `.refract-pr-alias` is `grid-column: 1 / 4`, so the alias run's budget is
  whatever track 3 has left after the action row has taken what it needs. Track
  3 carries nothing on row 1; it is pure spacer. The page's own comment beside
  the row already names the hazard: "The row is an extension point now (see
  ActionBar), so its width is not this page's to know: performerSource alone
  adds 360px to it." Measured by performer-more-actions at 1440: adding Stash's
  own caret to the More actions trigger grew it 95.16 to 104.27, the row 607.02
  to 616.13, and the alias run shrank 353.48 to 344.38, which took performers
  293 and 455 from three visible alias chips to two. Both already carried "Show
  all 12", so nothing became unreachable, but the same 9.1px arrives every time
  any plugin adds a control, and performerSource's pair already costs 202.
  **Recommendation:** `.refract-pr-alias { grid-column: 1 / -1 }`. The alias run
  is on grid row 2 and nothing else is, so spanning to the band's right edge
  overlaps nothing and decouples it from the row permanently. It widens the run
  at 1440 (about 80px on 257) and so is a deliberate composition change for the
  lane that owns `pages/src/styles/pages.css`, not a drive-by. Rules P6, P7.
- **The owned tag page's Merge is a door on every released Stash.**
  `pages-tag/src/tag/ActionBar.tsx` opens `TagMergeModal` from the component
  registry when it is there and otherwise falls back to a button labelled "Open
  Stash's page". Verified by performer-more-actions against the released tag:
  `TagMergeModal` is a plain export of `TagMergeDialog.tsx` with **no
  `PatchComponent` wrapper at v0.31.1**, so it is never in `PluginApi.components`
  and the fallback is what every user on this release sees. The label is honest,
  which is more than the performer page's old "More actions" managed, but it
  carries no explanation of what is behind it and it still replaces the page.
  **Recommendation:** the treatment performer-more-actions built for the same
  dialog. The item hands the page over AND presses Stash's own Merge button as
  soon as its `.details-edit` row exists, so the user sees the merge dialog
  rather than a bare page, with `useReturnFromDialog` (new in
  `pages/src/useHandBack.ts`, a two-line generalisation of the edit watcher) for
  the way back. Failing that, the door needs one line of explanation beside the
  label. Rules P4, P6, 6.5.
- **Two owned pages describe the performer row's contents wrongly, and so did
  the performer page.** `pages-group/src/group/ActionBar.tsx` says the owned
  performer page needs a More actions door because "Merge, Submit draft and Set
  image live in a row it does not render", and `pages/src/performer/ActionBar.tsx`
  said the same until performer-more-actions corrected it. Measured: Stash's
  `ImageInput` opens with `if (!isEditing) return <div />;` and all four detail
  pages pass `onImageChange={() => {}}` with `isEditing={false}` outside the edit
  form, so the second child of every stock `.details-edit` row is an empty `div`
  at 0 x 0 and **Set image is not a view-mode control anywhere in Stash**. It
  lives inside the edit form, which every owned page reaches with its Edit
  button. **Recommendation:** one sentence in the group bundle's comment. The
  studio bundle's version of the sentence ("Merge and Submit draft are the
  performer page's, not the studio's") is correct and needs nothing.

### multiview-wall lane, 2026-09-28

- **The Multiview sheet group is at the bottom of the phone sheet**
  (multiview-support). Closed by removal: the group is gone, and the
  Multiview tray, one tap from its dock slot, carries both of its rows
  (picking, and the filter card). Measured at 390: the sheet's groups are
  `Sort by, Saved filters, View, Actions`.
- **The desktop launcher floats over the bottom-right cards**
  (multiview-support section 6). Closed: `#mv-launcher` is hidden at every
  width; Open and Clear live in the tray.
## Owned create page (lane owned-create)

Rows first raised by `docs/briefs/owned-create/BUILD_LOG.md` section 4,
corrected by the round-2 review (`docs/briefs/review2-create/REVIEW.md`
section 7, review2-create at 22b617d) and the create-fixes-3 lane.

Still open:

- `/scenes/new` through the same `ImageInput` door: not built (recommended as
  its own lane).
- "Use Stash's form" does not carry the draft beyond the name. Now said on
  the link ("with the name only", "everything else here is left behind"),
  and from the search stage a kept, changed draft is asked about first
  (create-fixes-3, review2-create N3).
- Default ON here against LANE_TEMPLATE rule 5's default OFF: the author's
  decision, untouched.
- The development fixtures on :9992/:9994/:9995/:9996 no longer exist on
  disk.
- Carried from the fix lanes, not built: the query-sourced pill slots stay
  dashes on the preview (create-fix); react-select menus at 0.9 alpha with no
  blur over the drawer, the theme's 28px end band, and the drawer's 26-field
  single column on a phone with no section index (create-mint).
- **The theme's dock bypasses the router's leave prompt** (create-fixes-2
  open item; a separate lane, dock-router, owns it). Still live on `60a6e50`
  per review2-create; the dock-router fix is in `entity-pages` at `a74c620`
  and needs its own re-check on this page.
- **A one-row sideways scroller and the mouse wheel** is a theme-wide
  question: any one-row scroller the house adds meets review2-create N1. The
  create page answers it locally (a vertical wheel moves the faces row while
  it can move, then hands the wheel back to the page; create-fixes-3). A
  shared helper would be the theme's call.

Closed:

- No unsaved-changes prompt on the owned create page: closed by create-fix,
  measured again by review2-create including the kept draft.
- "Add and start another" and tag creation not run end to end: run end to
  end with local answers (review-create, create-fixes-2).
- Performance not measured: measured (create-fixes-2).
- Stash's stash-ID search modal not offered: a kept departure, reachable
  through the hand-back to Stash's form (judged to hold by review2-create
  section 4).
- **Scraper reads that come back empty are composed as records**
  (review2-create N2): the read record now keeps the picked result's name
  and its own link where the read lacks them, drops a site front-page link,
  and a read with no name on either side is reported as unreadable rather
  than composed (create-fixes-3).
- **The preview with no picture is an empty ground with the name**
  (review2-create N12): the card now shows the picture Stash will give,
  borrowed from a library performer on the same default slot and checked
  against the server (create-fixes-3, overseer's addition).

### filters-fixes lane, 2026-10-01

Built against `review-filters` (53130e2); `docs/briefs/filters-fixes/BUILD_LOG.md`
has the numbers.

- **Between 901 and about 1100 the open tab lies over toolbar controls.**
  Stash drops the toolbar's search field while the sheet is open at that width,
  so the toolbar starts at x 231 to 271, and the open tab (261 to 277.7) covers
  the last 16px of the saved-filters dropdown and, on `/scenes`, the first
  12.7px of the Filter button. The sheet already covers the dropdown's left end
  (the sheet-float coverage ruling), and both have twins inside the sheet. The
  tab's hit zone reaches back over the sheet's padding there, not onto the
  button. Dropping the tab below the toolbar at that width would hang it 22px
  past `/tags`' 145px sheet at the top of the page, which is the separation the
  author ruled out. **Recommendation:** leave, or ask whether the toolbar should
  keep Stash's open-sidebar width there now that the sheet floats. Rule P6.
  **Closed by filters-fixes-2** (2026-10-01): the overseer did not accept the
  968 frame. When a toolbar control is within reach of the open tab (901 to
  about 1050, read from the toolbar when the sheet opens), the tab drops below
  the toolbar on the sheet's edge, 8.4px clear resting and stuck, and the
  sheet gets a floor so the tab stays 16px above its foot (`/tags` 145 to
  184px at 968). Zero toolbar controls under the open tab at rest at any
  width.
- **44px tab hit area at 390 is not built.** The hit area is 24px (a
  transparent `::after`), 22.5 beside the toolbar because the toolbar keeps its
  own hits from x 22.5. 44 would take the first 21.5px of the search field.
  This replaces the filters-tab row's 18.9px exemption: the 24px floor is now
  met everywhere except the 1.5px the toolbar keeps.
- **The active-filter dot matches the view's default filter by type and
  modifier, not value**, and only for criteria the URL carries. An entity tab
  whose stored default carries criteria that do not appear in its URL would
  show the dot for them; none on this instance. Rule 6.11. **Closed by
  filters-fixes-2** (overseer ruling on review2-filters N3): the default
  subtraction is gone; the dot and the spoken count are Stash's badge count
  exactly (`/scenes` badge 1, dot 1, "Filters, 1 active").
- Closed by this lane: the aria-expanded mirror that never fired (tab-travel),
  the open tab's hover (tab-travel), the uppercase accessible name
  (filters-tab), the closed tab's shadow lost on focus (tab-travel), the
  first Escape doing nothing in the search field (filter-sidebar), the
  3.8px top line at 768 to 900 (sheet-float), the detail-page tab inset
  (filters-tab), the 18.9px short axis (filters-tab), and review-filters F1 to
  F4 and F6 to F10. The toolbar's first click still only dismisses, as the
  sheet-float row chose; navigation, the dock and the pager now act on the
  first click.

### filters-fixes-2 lane, 2026-10-01

Built against `review-review2-filters` (6573007) and the overseer's rulings;
`docs/briefs/filters-fixes-2/BUILD_LOG.md` has the numbers.

- Closed by this lane: R1 (the open tab's hit strip over the sheet's
  scrollbar; it now reaches outward, proven by real drags and clicks on the
  thumb at 1440, 968, 900, 807 and 600), the 901 to 1100 row above, the dot
  row above (N3), N2 (an entity tab's sheet that would not fit scrolls the
  list's toolbar to its line first, smooth or instant under reduced motion),
  N4 (a short entity list's sheet top above the window), N5 (the blank under
  a one-card entity list: 1,386 to 1,117px at 1440, 3,729 to 1,890px at 600;
  it was Refract's tab container and shut sheet, so it is fixed rather than
  ledgered), N6 (the phone Sort and view sheet now takes focus, keeps Tab
  inside, returns focus to the sort button, and is hidden when shut, which
  also took its rows out of the page's Tab order).
- **On an entity tab the open tab outlived its list.** Found here: Stash's tab
  container is `height: 100%` of a page-tall wrapper, so scrolled past a short
  list's end the open tab stayed at 28 while its sheet had left with the list.
  Closed by this lane: the container now ends just past the list.
- **The shut entity sheet loses its own scroll position.** It collapses to its
  padding after the slide (N5), so a sheet scrolled halfway down reopens at
  the top. Typed input and open sections survive. Accepted cost of N5; Rule
  P4 is untouched (the sheet stays mounted).
- **Mid-slide at 900 and below the travelling tab crosses the narrow
  toolbar's search field** while the sheet slides over the same field (the
  sheet-float coverage ruling). Nothing is under the tab at rest. Recorded,
  not a defect.
- Still open from earlier rows: F5 (phone sheet filter row, waiting on the
  author), the 44px hit area at 390, the toolbar's first click only
  dismissing (sheet-float), and the 0.8px headroom pin at 1440 (tab-travel).
