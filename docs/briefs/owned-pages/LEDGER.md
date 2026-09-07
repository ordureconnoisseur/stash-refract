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
- ~~**The owned studio band answers reduced transparency at 0.12.**~~
  **CLOSED** by the studio-fixes-4 lane. The band's
  `responsive.css` now answers 0.35, which is the value the theme's own
  performer band, the owned performer page, the tag band and the group
  band all use. Measured on /studios/464 at 1600 in both modes with the
  media feature emulated, over the 14px strip of band above the title
  where nothing is drawn but the wash: dark mean rgb(20.4, 17.2, 17.7)
  and channel spread 4.3, 3.5, 2.5 became mean rgb(30.9, 25.2, 18.7)
  and spread 11.7, 9.2, 2.5; light mean rgb(239.5, 232.7, 239.3) and
  spread 2.2, 2.9, 4.3 became mean rgb(239.6, 230.6, 228.6) and spread
  2.1, 3.7, 11.9. Nothing else moved: the band box is
  `[27, 76.8, 1546, 418.4]` before and after, zero backdrop filters, no
  horizontal overflow, zero console errors, and every reading of the
  band's micro-type is identical to the hundredth before and after
  (kin name 6.15 dark / 6.82 light, kin label 6.26 / 6.89, tile label
  6.15 / 6.82, kin count 15.56 / 15.99), because those sit on their own
  fills rather than on the wash. The one ink whose ground moved is the
  studio name, 15.39 to 13.32 in dark and 15.56 to 14.65 in light. No
  `transform: none` beside it, unlike the other three bands:
  `.refract-sr-blur` has no transform to reset. The row's second half
  stands and is a foundations question rather than this lane's: the
  theme's banded entity head answers the same query by removing the
  layer entirely (`18_entity_pages.css`), which is a different shape of
  answer.
- **The owned pages disagree about how a hand-over ends.** Three
  surfaces in one release, three contracts. The tag and group pages
  return from edit on `.detail-header.edit` leaving
  (`useReturnFromEdit`) and from their More actions door on Escape
  (`useEscapeToReturn`). The performer page now returns from edit on the
  same signal, from the same file copied byte-for-byte
  (`pages/src/useHandBack.ts`, performer-fixes-2), **and since
  performer-fixes-4 it returns from More actions on Escape as well**, so
  the three surfaces that have both doors now answer alike; the
  performer page keeps its explicit control beside the key, which the
  tag and group pages do not draw. The scene and studio pages take
  neither yet. Closes when one contract is chosen and one module holds
  it: three verbatim copies of the same file is the shape that asks for
  a shared module, and the fourth copy is the moment to write it. Raised
  by the review2-performer reviewer.
  (`pages/src/useHandBack.ts`, performer-fixes-2), but returns from More
  actions on an explicit control plus the next navigation rather than on
  Escape. The scene and studio pages take neither yet. Closes when one
  contract is chosen and one module holds it: three verbatim copies of
  the same file is the shape that asks for a shared module, and the
  fourth copy is the moment to write it. Raised by the review2-performer
  reviewer. **The count is now FIVE verbatim copies**, re-counted in the
  source by studio-fixes-4: `pages/src/useHandBack.ts`,
  `pages-group/src/group/useHandBack.ts`,
  `pages-scene/src/scene/useHandBack.ts`,
  `pages-studio/src/studio/useHandBack.ts` and
  `pages-tag/src/tag/useHandBack.ts`. The row's own sentence about the
  fourth copy is a copy overdue.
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
  contract. **The scene panel has now taken the same port**
  (`pages-scene/src/scene/SceneRoute.tsx`, scene-fixes-3, review round 3
  finding 1): measured there, Edit or Merge took the rating group from 3
  children to 1 and the strip from 9 visible controls to 8, and the
  control that went was the same plugin's favourite heart. One thing had
  to change and it is worth knowing before the third port: on the scene
  page the stage cannot be a `display: contents` wrapper, because
  `07_scene_details.css` and `01_tokens.css` build the whole two-column
  scene layout out of `.row:has(> :is(.scene-tabs, .image-tabs))` and
  `display: contents` is transparent to LAYOUT but not to SELECTORS. The
  stage there IS `.scene-tabs`, inserted as the SIBLING of a
  `display: contents` marker React renders, so the panel's root stays a
  direct child of Stash's row. **The studio, tag and group hand-backs
  still want the same port**: each unmounts its header on the way over,
  each is a surface a plugin can anchor on, and a per-lane patch would
  give five pages five contracts. Each needs the same check the scene
  page needed, which is whether anything selects its root by position.
  Closes when the standby stage is a shared module the five routes call,
  with the stage element and its insertion as parameters, in the same
  place as the row above about how a hand-over ends. Raised by the
  review3-performer reviewer, built on the performer page only.
  **The hand-over itself still loses the plugin's node, and that half
  is accepted for 1.25.0.** The standby stage cures the hand-BACK: the
  band comes home with every injected node on it, five trips out of
  five. What it does not cure is the hand-over, because the stage
  leaves the document with the plugin's node inside it while Stash's
  own header renders a fresh `.quality-group` that Advanced Rating
  never re-polls: `onLocationChange` compares `window.location`'s
  pathname against its own `lastPath` and a hand-over changes neither.
  Measured by the review on 265 at 1600 dark with real pointer clicks,
  and confirmed on 257 by this lane: the header Stash
  hands the user carries the identical class string to the one the
  theme's page shows all the time (`detail-header full-width
  refract-ph refract-ph-hang`), one `.quality-group` and one
  `.rating-stars`, and zero `#perf-rating-trigger` where the theme's
  page has one; the same for the Edit form. It is one control missing
  for the length of a hand-over against three missing for the same
  length under the `display: none` alternative (the rank badge, the
  record pill and both performerSource image buttons), so the trade is
  the right way round and the residue is the cost of it. Leaving the
  injected node on Stash's group on the way out is the shape of the
  answer, and it belongs in the shared standby module rather than in
  one page, because all five pages will want the same contract.
  Raised by the review4-performer reviewer as N2, accepted by the
  performer-fixes-4 lane.
  **Measured on the studio page too** (review round 4, N2 and N3), on
  both doors: a stand-in plugin that copies Advanced Rating's two
  documented behaviours appends one node to the band, and Edit then
  Cancel takes `#studio-page` from 1,191 nodes to 318 to 1,190 on the
  details-panel door and 527 to 221 to 526 on the page-override door.
  The one node in each difference is the plugin's, and it never comes
  back, because the page never navigated. Nothing on this Stash anchors
  on a studio header today (`advanced-rating-ui.js` declares `scene` and
  `performer` only, and a sweep of `#studio-page` for a class neither
  Stash nor the theme mints finds only refract's own injections), so on
  this surface the mechanism is real and the victim is hypothetical. The
  studio page also carries the STANDING-STATE twin of it (N3): on the
  details-panel door, which is every released Stash, Stash's own
  `.detail-header` stays in the document at `display: none` with 14
  buttons and links inside it, so the document holds two `.details-edit`
  and the FIRST in document order is the invisible one, permanently
  rather than for the length of a hand-over. That is not an
  accessibility defect (`display: none` takes the subtree out of both
  the accessibility tree and the tab order: 132 visible focusable
  elements with the switch on against 133 with it off), and it is the
  price of a decision that is otherwise right, because Stash's panel has
  to stay mounted for the Edit button to reach Stash's own toggle. The
  same answer closes both: out of the DOCUMENT through a portal the
  route lifts out, not `display: none`. Filed rather than built by
  studio-fixes-4, because a fifth per-lane copy of `useStandbyStage` is
  the thing this row exists to prevent.
  review3-performer reviewer, built on the performer and scene pages.
- **Two tokens for the foundations**: a `--danger-tint` (the danger glaze
  on the tag and group action rows is still two literals) and an ink
  counterpart to `--scrim-rgb`, which bible 3.2 describes but does not
  define (the group page's scene number writes the literal with the
  reason beside it). Raised by the taggroup-fixes lane. **The studio
  page's Delete adds more of the same literal**, and the count is
  THIRTEEN rather than four. Corrected by the review3-tag-group reviewer
  and re-counted in the source by taggroup-fixes-3: `rgba(var(--danger-rgb),
  ...)` appears five times in `pages-studio/src/styles/cascade.css`,
  four times in `pages-tag/src/styles/cascade.css` and four times in
  `pages-group/src/styles/cascade.css`. review2-studio's two, plus the
  light hover arm studio-fixes-2 added, are the studio half of it; the
  tag and group action rows carry the same recipe. A `--danger-tint`
  and a hover step would take all thirteen. Nothing was invented to
  avoid the token; the numbers are the ones already in the files.
- **The action row's labels and the delete question are hardcoded
  English on all four owned pages, where Stash localises them.** Raised
  by the review4-studio reviewer, read out of the source and off the
  rendered dialogs. `pages-studio/src/studio/ActionBar.tsx` writes the
  literals `Edit`, `Auto tag&#8230;` and `Delete`, and
  `"Delete " + studio.name + "?"` for the confirmation, where
  `ui/v2.5/src/components/Shared/DetailsEditNavbar.tsx` uses
  `actions.edit`, `actions.auto_tag`, `actions.delete` and
  `dialogs.delete_confirm` ("Are you sure you want to delete
  {entityName}?"). `pages-tag`, `pages-group` and `pages/src/performer`
  each write the same two literals in their own `ActionBar.tsx`. The odd
  part is that the same file went to real trouble to localise the Auto
  tag warning: `AUTO_TAG_MESSAGE_IDS` carries three of Stash's own
  message ids through `FormattedMessage` with an English fallback, so on
  a non-English Stash a translated warning paragraph sits above three
  buttons that did not translate. On an English Stash the difference is
  invisible and the owned delete wording ("Delete Brazzers?") is the
  better sentence by 6.21. P6, read at the level it is meant: a
  translated label is something Stash did. `plugin-api.ts` already
  publishes `formattedMessage()` for exactly this, so the labels are
  three call sites away and the dialog is one more with an `entityName`
  value. Left for one shared pass across the four `ActionBar.tsx` files
  rather than four copies of a fix, in the same place as the shared
  dialog module: studio-fixes-4 owned `pages-studio/` only and a fix in
  one of the four would have made the divergence worse rather than
  better.
- **The owned pages disagree on the weight of a text disclosure, and it
  is THREE answers rather than two.** Corrected by the review3-tag-group
  reviewer and re-counted in the source by taggroup-fixes-3: `pages/`'s
  `.refract-pr-more` is `--fs-base` at 600, `pages-studio/`'s
  `.refract-sr-more` and `.refract-sr-kin-more` are `--fs-sm` at 500
  (studio-fixes-2, because `--fs-sm` at 500 is also the house chip and
  two weights at one size was that review's finding), and the tag page's
  `.refract-tr-reveal` and the group page's `.refract-gr-more` are
  `--fs-sm` at 600, which taggroup-fixes-3 took to **500** in the same
  pass: recounting the tag band's type census at every width, rather than
  at the design width only, found that the reveal is drawn only when its
  content is clipped, which is at 600 and below, and that there it put an
  11.2 / 600 rung beside the band's 46 chips at 11.2 / 500. Folding it is
  what took that band to seven pairs at 390 as well as at 1600. So three
  of the four owned pages now say `--fs-sm` at 500, on the studio page's
  own reasoning, and the row is down to **two answers**: `pages/` at
  `--fs-base` / 600 against the other three. That last one is its lane's.
  It is the same question as the alias chip's weight, which
  review2-studio asked be settled once across the owned pages rather
  than per band.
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
  it; it is fifteen lines beside `PROBE_DRAG`. **CLOSED.** The shared
  `tools/measure/probe.js` carries `PROBE_CLICKS` (a real press and
  release at each point in turn, 900ms apart, immediately before
  `PROBE_ACTIONS` and `PROBE_KEYS`), so every addition this row listed is
  now in the shared file. studio-fixes-4 proved both of this page's
  confirmations through it and through `PROBE_ACTIONS`' `clickSel`,
  changing nothing in its copy but the port. Closed by the studio-fixes-4
  lane.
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
  **The `title` fallback is the entity grids' and not the performer
  grid's**: on `grid/` the hit-layer elements carry no `title` at all,
  only `aria-label`, and the two sub links are real links with real
  names, so nothing there is unreachable and nothing there says the words
  on hover. Measured by review4-grid section 6.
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
  `grid-entities/plate.ts`. **Closed for `grid/` too**: `grid/src/plate.ts`
  and `grid/src/renderer.ts` redefine the three shadow properties in
  `makeCanvas` and carry the `DROP` factor, and review3-grid's numbers are
  the proof. **Still open in `grid-scenes/src/plate.ts`**, which writes a raw
  `ctx.shadowBlur = 8` at two call sites with no compensation, and in
  `pages-front/src/frame.ts`, which writes a raw 24 and a raw 12. Raised by
  the entitygrids-fixes-2 lane, halved by grid-fixes-3, re-scoped by
  grid-fixes-4.
- **The canvas hover does not draw the theme's 3D tilt or its glare, on any
  of the three grids.** `initCardTilts` in refract.js binds
  `.grid-card, .scene-card, .performer-card, .wall-item`, and `.grid-card`
  is the class Stash's `GridCard` puts on all five entity types, so the
  tilt reaches every card on every one of the eight canvas lists. On hover
  it writes `perspective(800px) rotateX(...) rotateY(...)` from the
  pointer's position, `TILT_MAX = 12` degrees, plus a `.stash-tilt-glare`
  overlay whose white gradient is rotated to face the pointer and faded to
  `((x + y) / 2) * 0.18`. No canvas grid draws either. Measured by
  review4-entitygrids: at two pointer positions on `/studios?perPage=250`
  the DOM card's top-edge centroid moves 134.59 to 141.13 and its left edge
  10.26 to 15.15 while the canvas's drawn card is byte-identical, mean
  absolute difference 0.000 against the DOM's own 5.914. **RULED for
  1.25.0: not drawn, and named.** Tilt on canvas is a later phase, the same
  ruling the performer grid took. entitygrids-fixes-4 put it first in the
  entity grids' console not-drawn line; the scene-grid lane recorded it in
  its build log; the performer grid and the scene grid still do not name it
  in a console line, and the settings help text for all three switches
  still does not name it. Rule 6.21.
- **The hit layer follows the hover transform on the entity grids only.**
  A canvas grid draws its cards on one surface and lays real DOM targets
  over them, and a hovered card is drawn 1.04 larger than its resting box,
  so a target that stays at the resting coordinates drifts off the mark it
  covers. On `grid-entities` that cost up to 6.8px of overhang and put the
  right 2.9px of a drawn O chip outside its own target, where a click fell
  through to the card. **CLOSED for `grid-entities/`
  (entitygrids-fixes-4)**: `GridController.hoverTargets` scales the hit,
  the checkbox, the favourite and every count chip about the card's centre
  with the same `HOVER_SCALE` the renderer draws with, and raises them over
  a resting neighbour's chips the way the DOM's `z-index: 1000` does. Worst
  overhang 0.71px after, and the hovered chips land within 0.59px of the
  DOM's. **`grid/` and `grid-scenes/` build their hit layers the same way
  and have not been checked**: both position every rect once at mount and
  neither has a hover path that touches them. Raised by review4-entitygrids.
  the proof. **The two pill sites in `grid-scenes/src/plate.ts` and the
  duration pill's own text shadow are closed** (scenegrid-fixes-3 for the two
  box-shadows, scenegrid-fixes-4 for the text shadow the first pass missed,
  which was review4-scenegrid N5). **FIVE sites in that file are still open**:
  the banner's neon chain and its number's text shadow, the avatar halo at
  `0 0 10px`, the studio logo's and the studio text's `0 0 3px` ink, the tier
  ribbon's and the sparkle's. They are NOT a straight multiply, because each
  was tuned against the DOM with the halving already in force and measured as
  matching; what they need is one lane that ports each from its CSS number,
  multiplies, and re-measures the element it belongs to. `pages-front/src/frame.ts`
  writes a raw 24 and a raw 12 and is untouched. Raised by the
  entitygrids-fixes-2 lane, halved by grid-fixes-3, re-scoped by grid-fixes-4
  and again by scenegrid-fixes-4.
- **A canvas shadow inherits the SOURCE's alpha; a CSS `box-shadow` does
  not.** The other half of the same trap, and the larger half, so the lane
  that takes the five sites above must carry it or it will multiply the
  radius and leave the alpha, which is what round 3 did. Chrome multiplies a
  canvas shadow by the alpha of the shape casting it; CSS paints a box-shadow
  off the border BOX. Benched with the fill's alpha as the only variable,
  profiled outward from the shape's edge: the DOM's falloff is byte-identical
  at fill alpha 1.00 and 0.12 (`103.4 81.6 61.0 44.1 30.2 ...`), the canvas at
  0.12 reads `11.8 9.1 6.8 4.5 2.9 ...`, and its interior comes out too BRIGHT
  as well (55.1 against the DOM's 31.0) because the weak shadow is painted
  under the translucent fill rather than behind an opaque one. The remedy is
  the performer grid's from grid-fixes-2 finding 11 and it is exact: cast the
  shadow off an OPAQUE shape inside an even-odd clip that excludes the shape
  itself, then paint the translucent fill on top with no shadow. Closed for
  `grid-scenes/`'s two pills; **every other site in `grid/`, `grid-entities/`
  and `pages-front/` that draws a shadow under a translucent fill is drawing
  it weak and has not been checked.** Raised by review4-scenegrid N3, measured
  and fixed for the scene grid by scenegrid-fixes-4.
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
- **The scene grid's DURATION pill lacks the DOM's backdrop blur.**
  DEFERRED, twice over: the fix needs the plate baked against the cover
  rather than beside it, which is a phase and not a fix. Corroborated rather
  than re-litigated in review round 2: across 20 cards the drawn pill
  interior correlates with the cover behind it at 0.88 on the canvas and 0.89
  on the DOM, so the transparency is there in both. **The row said "duration
  and count pills" and that was wrong**: `.stash-o-count` and
  `.stash-tag-count` compute `backdrop-filter: none` on the live DOM card and
  so does every ancestor up to `.scene-card`; only `.stash-duration-pill` has
  one (`blur(10px) saturate(1.4)`). Round 3 measured a residual BETWEEN the
  two count pills and attributed it here, and it was the shadow alpha in the
  row below; with that closed the same box reads 0.48 accent units from the
  DOM against 5.00 before. What is left of F12 is the duration pill's
  interior alone, 87.36 against the DOM's 94.04 in luminance. Raised by
  review-scenegrid F12, carried by scenegrid-fixes and scenegrid-fixes-2,
  re-scoped by scenegrid-fixes-4 on review4-scenegrid N3.
- **The scene grid snaps its hover fades where the DOM transitions them.**
  The rating banner and the tier ribbon go to alpha 0 instantly on the
  canvas (scenegrid-fixes-2 N2) where the DOM eases them over 0.5s and
  `--dur-move`. Deliberate: every other hover response on the canvas card
  already snaps (the 1.04 scale, the warmed rim, the checkbox appearing), and
  an eased alpha is one more thing lite mode would have to stop. Revisit
  if the card's hover gets a motion pass. Raised by scenegrid-fixes-2.
  (The row said "the 2px lift"; the lift was removed by scenegrid-fixes-4,
  because `03_cards.css:118` scales the card and does not move it.)
- **CLOSED (scenegrid-fixes-4): the scene grid's hover was bound to the hit
  rect, so every control that is a sibling of the hit turned the card's hover
  off.** Bound to the card HOST now, so the browser computes the union and a
  control a third-party plugin appends later is covered too. `grid/` already
  keeps an explicit Set for the same reason (grid-fixes-2 finding 3);
  **`grid-entities/` has not been checked for this shape.** Raised by
  review4-scenegrid N1 and N2.
- **CLOSED (scenegrid-fixes-4): `prefers-reduced-transparency` was
  unanswered in `grid-scenes/`.** The config signature could not carry the
  mode, so the canvas could not respond to it even in principle. It carries
  it now and the untiered plate goes opaque, which is the answer `grid/` has
  had since grid-fixes-2 and what `01_tokens.css` does to `--glass-bg`.
  `pages-front/` and `grid-entities/` have not been checked. Raised by
  review4-scenegrid N4.
- **Performer grid drops the favourite vignette under reduced motion**
  where `03_cards.css` keeps it static (grid-fixes-2 shows the heart at
  rest instead; the two now say the same thing differently). Decide one
  answer. And where both builds do scatter the static hearts across the
  card, the canvas puts fewer of them in the picture's middle band: **264
  against the DOM's 1199** under reduced motion and 692 against 1548 at
  default motion, while the whole-card counts stay close (2760 against
  3122 at default). So this half is where the hearts land rather than
  whether they are drawn. Raised by the scenegrid-fixes lane, the second
  clause by review4-grid section 6.

## Inherited from Stash

Drift Refract did not introduce and does not currently own, kept here because
a reviewer finds it on a Refract surface and needs to know it was seen. These
rows are drafted for DESIGN_SYSTEM section 9, which is the drift ledger
proper; that file belongs to the foundations lane, so the row waits here for
it rather than being written into someone else's file.

- **The settings switch's touch target is 41 to 43 by 25 to 26** (2026-09-07).
  Hit-tested with `elementFromPoint` at every pixel around the control, on a
  live row and an inert one, at 1440 and at 390, before and after
  settings-fixes-2's alignment change: 43 x 25, 43 x 26, 42 x 26 and 42 x 25
  across the twelve readings, the 1px spread being subpixel rounding of a
  2.95rem by 1.72rem track. Round 3 read 41 on the short side and asked for
  the range to start there; round 4 re-hit-tested three rows at three widths
  and read **41 x 25** on Studio and Tag at 1440 and Studio at 968, 43 x 25
  and 43 x 26 on Lite mode, and 42 x 25 on all three at 390, with the drawn
  `::before` 41.30 by 24.08px at every width. Corrected by polish-4 to the
  range both rounds measured. The 44px floor is missed on the short axis at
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
- **Stash's tag chips announce the hierarchy divider** (2026-09-07). The
  `<span class="vertical-line">` Stash puts inside a chip holds a literal
  `|`. N7 pushed the character out of a 1px box so it is no longer drawn
  and a hairline rule is drawn in its place, but the character is still in
  the accessible name: Chrome's tree reports "Usage axis |" and
  "Tattooed |" on the owned tag page and "Usage axis|" on the theme's, so
  a screen reader announces a divider as part of the tag's name.
  `aria-hidden="true"` on that span would settle it and it is Stash's
  markup either way, on the theme's page as well as the owned one. Raised
  by the review3-tag-group reviewer. Rule 6.12.
- **Stash's `.collapse-button` carries no `aria-expanded`** (2026-09-07).
  The Custom Fields disclosure toggles correctly on both the owned tag
  page and the theme's (its values render when open and the control
  round-trips), and its accessible name and role are right ("Custom
  Fields", button), but its state is never announced. Identical on both
  pages, so it is Stash's control rather than the owned page's. Raised by
  the review3-tag-group reviewer.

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


- **Lite mode does not strip `backdrop-filter` from the playing card's four
  performer stat badges** (2026-09-07). **CLOSED by polish-4.**
  `16_playing_card.css:536` set the blur `!important` at (0,4,1) against
  `15_lite.css:24`'s universal `!important` at (0,2,1), so between two
  `!important` declarations specificity decided and the card rule won
  whatever the load order was. Measured with the class held at boot rather
  than toggled: 4 blurred elements left in the settings section and 156
  across 40 performer cards on `/performers`, all of them
  `.stash-perf-rating`, `.stash-perf-age`, `.stash-perf-ocount` and
  `.stash-perf-scenes` at `blur(6px)` over a transparent background. The
  lite sheet now names those badges with `.refract-lite` in the same chain,
  (0,5,1): 0 and 0. It was theme-wide, not a settings bug; the customiser's
  preview is only where the review could see it. Raised by review4-settings
  N2. Rule P5 and 10.3.
- **The card customiser's preview cards keep their own links in the tab
  order** (2026-09-07). **CLOSED by polish-4.** Six focus stops inside the
  preview on a drawer that opens by default, five of them links out of
  Settings and one the Advanced Rating plugin's favourite button on a real
  scene, measured with real Tab presses; as many as forty-five when the
  rolled card carried a tag row. Every focusable inside
  `.refract-preview-cards` now takes `tabindex="-1"`, kept current by a
  `MutationObserver` because the cards, the injected performer circles and
  the plugin's button arrive over several ticks. No `aria-hidden`: the scene
  title and the performer name are how a reader knows what the preview is
  showing. Raised by review4-settings N5. Rule 10.3 and P6.
- **The customiser's kind tabs were a tablist with no `aria-controls`, no
  `tabpanel` and no arrow keys** (2026-09-07). **CLOSED by polish-4.** The
  stage is the tabpanel, both tabs name it, only the selected tab is a tab
  stop, and ArrowLeft and ArrowRight move selection and focus together with
  a wrap at each end, verified with real key presses. Raised by
  review4-settings N6. Rule 6.23, 6.6 and 10.3.
- **The accent row's ninth button, the light/dark toggle, was outside round
  3's fix** (2026-09-07). **CLOSED by polish-4.** It carries `aria-pressed`
  and the row's help, and Chrome's tree reports `pressed` false in dark and
  true in light, tracking `.is-active` in both directions. Raised by
  review4-settings N1. Rule 6.6 and 10.3.
