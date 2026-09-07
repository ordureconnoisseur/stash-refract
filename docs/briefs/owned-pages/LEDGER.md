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
- ~~**The reveal control's hover is a no-op in `pages/` and
  `pages-studio/`.**~~ **CLOSED** by the studio-fixes-3 lane, on all four
  controls. The row was half right: in dark the ink genuinely did not
  move, and in light it moved the wrong way. Measured from rendered
  pixels rather than from 14_light's note, on the bands' own grounds:
  `.refract-sr-kin-more` and `.refract-sr-more` went 11.36 at rest to
  **3.92** on hover, `.refract-pr-more` 11.19 to **3.87**. All three now
  take the house glaze the tag and group pages took (`--accent-tint`
  under an unchanged `--accent-ink`) and read 10.12, 10.12 and 9.88 on
  hover in light, 6.70, 6.64 and 6.52 in dark, where the hover is now
  visible at all. The two studio controls carry the glaze as a 4px spread
  shadow because they are `padding: 0` and padding would have moved them;
  every box is identical to the pixel before and after. Raised by the
  taggroup-fixes-2 lane.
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
- **A hand-back has to give a plugin its nodes back, and four pages have
  not been taught how.** Measured on the performer page (review round 3
  finding 1, built by performer-fixes-3): unmounting the band on Edit or
  on the More actions door destroys everything a plugin appended to it,
  and Advanced Rating re-injects only on a CHANGED `stash:location`
  pathname, which a hand-over is not. Its button went 629 nodes to 623
  and stayed gone until the next navigation. Re-dispatching the signal
  does not reach it: the plugin reads `window.location.pathname` itself
  and compares it with its own `lastPath`, so no event this page can
  fire looks like a route change. The cure is in the page: the band
  stays MOUNTED for the length of the hand-over and leaves the DOCUMENT
  through a portal whose container the route lifts out, so React's tree
  and every injected node survive while nothing of ours answers a
  `document` query. `display: none` is not enough and the reason
  generalises: Ascension and performerSource both dedupe on whether
  their own node exists anywhere in the document, and performerSource
  takes the first `.details-edit` it finds, so a hidden copy costs
  Stash's own header three controls for the length of the hand-over
  (measured: the rank badge, the record pill, and both image buttons).
  `pages/src/performer/PerformerRoute.tsx` holds the mechanism
  (`useStandbyStage`) and `PERFORMER_ROUTE_MAP.md` item 1 holds the
  contract. **The scene, studio, tag and group hand-backs have exactly
  the same shape and should take the same answer**: each unmounts its
  header on the way over, each is a surface a plugin can anchor on, and
  a per-lane patch would give five pages five contracts. Closes when the
  standby stage is a shared module the five routes call, in the same
  place as the row above about how a hand-over ends. Raised by the
  review3-performer reviewer, built on the performer page only.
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
  hover state could not be measured without it. **The shared probe now
  carries all of those.** One addition is outstanding:
  `PROBE_CLICKS="x,y;x2,y2"`, a real pointer press and release at each
  point in turn, written into studio-fixes-3's private copy. `PROBE_DRAG`
  can already do one click with a zero delta, and a confirmation dialog
  needs two, because the second target does not exist until the first
  click has landed. Any lane proving a guarded destructive action needs
  it; it is fifteen lines beside `PROBE_DRAG`.
- **Entity grid thumbnails are softer than the DOM's** (sharpness 0.79
  to 0.94 of the DOM's on tag, gallery and image cards after baking at
  2x; the remainder is GPU minification). The only thing that closes it
  is a Catmull-Rom resample at about 62ms per thumbnail. Reported, not
  shipped. Raised by the entitygrids-fixes lane; the floor re-measured
  independently at 0.794 on the worst tag cover by the review2 lane.
- **Hover popovers behind a card's counts** are absent on every canvas
  grid (performers, scenes, the five entity types). Listed in the
  settings copy and the console; a build item for a later round. The
  chips do carry their label, but as a native `title` tooltip: the words
  arrive after the platform's delay in an unstyled OS bubble where
  Stash's arrive at once in the themed bootstrap popover 6.8 re-pegs.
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
- **The entity grids' 40px bleed is enough for what those five cards
  draw.** Measured independently by the review2 lane: the band above row
  one matches the DOM to 0.19 grey levels, max 2, and the wrapper tracks
  scroll rather than sitting at a fixed offset. No tier selector in
  `03_cards.css` reaches a studio, tag, group, gallery or image card, so
  there is no halo to clear. Raised by the entitygrids-fixes-2 lane.
- **The entity grid's chip glyphs are the theme's own, not Stash's**, and
  that is now deliberate: `refractifyCardPopoverIcons` in refract.js
  rewrites eight of the ten count-row icons in place with the navbar
  glyphs, so the canvas draws those eight and FontAwesome only for the
  two the theme leaves alone. If that swap is ever removed, `icons.ts`
  has to follow it. Raised by the entitygrids-fixes-2 lane.
- **Canvas shadows are DEVICE pixels, not user units.** Chrome does not
  apply the transform to `shadowBlur` or the shadow offsets, so every
  shadow baked on a 2x context is half the size it asks for. Fixed in
  `grid-entities/plate.ts`. **Closed for `grid/` too**: `grid/src/plate.ts`
  and `grid/src/renderer.ts` redefine the three shadow properties in
  `makeCanvas` and carry the `DROP` factor, and review3-grid's numbers are
  the proof. **Still open in `grid-scenes/src/plate.ts`**, which writes a raw
  `ctx.shadowBlur = 8` at two call sites with no compensation, and in
  `pages-front/src/frame.ts`, which writes a raw 24 and a raw 12. Raised by
  the entitygrids-fixes-2 lane, halved by grid-fixes-3, re-scoped by
  grid-fixes-4.
- **The canvas grids ship as PREVIEWS in 1.25.0, with three things a user
  can do on the DOM card that a canvas card does not draw**: the card's
  back, Ascension's rank badge and score, and the hover popovers behind a
  card's counts. Every switch is opt-in and defaults off, and the gap is
  the reason it stays that way rather than becoming the default. Round 3
  re-raised it as review3-grid R1 and the ruling was that the preview
  answer stands for this release: the flip, the rank and the popovers are
  not built this round. Raised by review-grid, re-raised and ruled on by
  review3-grid.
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
  same floor. Raised by the entitygrids-fixes-2 lane.
- **The entity grid's hover glow is one blur where the CSS is two
  shadows with spread** (`0 0 40px 6px` and `0 0 90px 18px` on
  `.grid-card:hover`). Measured just outside a hovered studio card's
  right edge: the DOM lifts the gutter to 26 to 31 and the canvas reads
  14. Raised by the entitygrids-fixes-2 lane.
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
  Round 3 separated the two: `.refract-accent-swatch` is Refract's own
  element at Refract's own size, so polish-3 gave it a 44 x 44 band
  (measured 44 to 45 on both axes for all nine, 30 x 30 before) and this
  row is now Bootstrap's switch only.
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

- **Three controls in the studio band's tab order have no accessible
  name, and the rating stars are five buttons all named `0`**
  (2026-09-07). Read from Chrome's accessibility tree over CDP
  (`PROBE_AX_SEL`) on `/studios/464` at 1600: of 29 focus stops, the
  link, Twitter and Instagram dropdown toggles beside the studio name
  (`minimal link dropdown-toggle btn btn-primary` and its two siblings)
  announce as `button` with an empty name. They carry no text, no `title`
  and no `aria-label`. With the switch off, Stash's own header gives the
  same three toggles the same empty names and the same five `0` stars, so
  both are Stash's `ExternalLinkButtons` and `RatingSystem` as Stash
  names them, not the owned page's markup. What makes it visible on this
  surface is that the band DOES name its own icon buttons ("Add to
  favourites", "Mark as organised", where Stash's stock page gives "" and
  "Organized") and its own Stash ID link ("stashdb.org", where Stash's
  announces the raw UUID), so the page already sets a higher bar than the
  two controls it inherited unchanged. A `title` on them is a change to
  Stash's component. Present on every studio with an external link, which
  is most of them. Raised by the review3-studio review (R4), filed by
  studio-fixes-3. Rule 6.11.
- **Two keyboard divergences on the owned pages, accepted as unstated in
  the UI.** From `docs/briefs/rating-keybinds/BUILD_LOG.md`: on an owned
  page `e` means edit this entity, so a tab list's own "edit selected" `e`
  is dead there; and no key fires while a modal is open, where Stash
  leaves `e`, `d d` and the rating sequence live under a Bootstrap modal.
  Round 3's R5 ruled the Previews intro must not claim flat parity, so it
  now says only what does carry over ("The rating and edit keys work on
  these pages too") and the two divergences live here rather than in the
  panel. Raised by review3-settings R5, filed by polish-3.
- **The canvas grids still freeze the tier halo at alpha 0.86 under
  reduced motion**, where the DOM card now hands every tier the resting
  rim every other card has and no halo at all (03_cards.css, the
  reduced-motion block). Measured on the DOM side: every tier's
  border-color equals the unrated card's, dark `rgba(255, 255, 255, 0.12)`
  and light `rgba(147, 51, 234, 0.18)`, and no card's rect moves over
  1.8s. `renderer.ts` returns before the float and keeps the static halo,
  so the two surfaces now disagree in the other direction. The canvas
  should follow the fixed theme; grid-fixes-4 measures it. Raised by
  review3-grid R2, half-closed by polish-3.
- **"Reorders glide rather than snap" still describes an animation** in
  the Group plugins by enabled state help, the third of review3-settings
  R8's three bullets. The round-3 ruling to this lane named the other two
  strings only, so it was left as written rather than re-worded outside
  the ruling. Raised by review3-settings R8, deferred by polish-3.

- **`stash-perf-empty` has no CSS rule.** refract.js adds the class to an
  empty stat pill and its comment says CSS dims it; nothing in `css/`
  matches it, so the DOM card draws an empty pill at full strength (its
  star peaks at 244, the same as a filled pill's) and the canvas grids now
  match that. Decide: add the dimming rule the comment promises (both the
  DOM card and the canvases follow), or drop the class and the comment.
  Raised by the grid-fixes-3 lane.

- **`08_misc_mid.css`'s `.details-edit .btn.btn-secondary` hover ink is
  `#fff !important` with no light arm**, so every secondary button in that
  row on Stash's own edit forms goes white on a pale ground on hover in
  light mode (measured 1.35 to 1.40:1 on the studio band before
  studio-fixes-3 scoped a fix to the owned page). Theme-wide; fix the
  block once for every surface in a point release. Raised by the
  studio-fixes-3 lane.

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

