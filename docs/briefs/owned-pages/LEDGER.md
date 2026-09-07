# Owned pages ledger (open items after review round 1)

Items the fix lanes handed back rather than fixed, and what waits on a
ruling. Each row says who raised it and what closes it. Rows are removed
when closed, not struck through.

## Rulings needed

- **Zero-count destinations on an empty entity (T6).** The owned tag page
  drops six rail destinations when their counts are zero; the same
  question applies to the owned performer and group pages. The 1.24 rule
  is that nothing Stash shows disappears by default, so the answer is to
  match Stash's stock page for the same entity exactly. Raised by the
  taggroup-fixes lane. Closes with a measurement of the stock page and a
  fix across all three pages.

## Build follow-ups

- **Performer page More actions door.** Should take the `useHandBack`
  signal (Stash's `.detail-header.edit` class arriving then leaving) that
  the tag and group pages use, instead of ending on the next navigation
  with an explicit return control. `pages-tag/src/useHandBack.ts` is
  written to be copied verbatim. Raised by the taggroup-fixes lane.
- **Group band tag chips** still take `04_filters`'s detail-pill
  treatment; the exclusion added for the tag page is scoped to
  `.refract-tr *` on purpose. Raised by the taggroup-fixes lane.
- **Two tokens for the foundations**: a `--danger-tint` (the danger glaze
  on the tag and group action rows is still two literals) and an ink
  counterpart to `--scrim-rgb`, which bible 3.2 describes but does not
  define (the group page's scene number writes the literal with the
  reason beside it). Raised by the taggroup-fixes lane.
- **Retired `refract.pcHideRating` key** still read in refract.js; remove
  in 1.25.1 with its settings row.
- **Performer page card shows four dashes** when every stat is empty;
  should show nothing or a single line.
- **Rig additions from the reviewers** (PROBE_HOVER, PROBE_MEDIA,
  autoplay, `Storage.prototype` seeding, the two-dev-plugin recipe) to
  fold into `tools/measure/` so the next round does not rediscover them.
- **Entity grid thumbnails are softer than the DOM's** (sharpness 0.85
  to 0.94 of the DOM's on tag, gallery and image cards after baking at
  2x; the remainder is GPU minification). The only thing that closes it
  is a Catmull-Rom resample at about 62ms per thumbnail. Reported, not
  shipped. Raised by the entitygrids-fixes lane.
- **Hover popovers behind a card's counts** are absent on every canvas
  grid (performers, scenes, the five entity types). Listed in the
  settings copy and the console; a build item for a later round.
- **Gallery and group rating banners on the entity grid** draw without a
  measured treatment because no rated instance of either exists on this
  library; log the subject and read one from a fixture that has them.
- **The performer grid canvas is the viewport's height**, so tier halos
  are clipped above its first row the way the scene grid's were (fixed
  there with a 60px vertical bleed, scenegrid-fixes F4). Measured at a
  1440 by 1000 viewport with all three switches on: performer grid
  1494 by **1000**, no bleed at either end. Mirror the bleed. Raised by
  the scenegrid-fixes lane, split and re-measured by scenegrid-fixes-2.
- **The entity grids carry 80px of vertical bleed where the scene grid
  carries 120**, measured on the same viewport: entity grids 1526 by
  **1080** (40px each end), scene grid 1494 by **1120** (60px each end).
  Whether 40 is enough for the halo the entity cards draw is a
  measurement nobody has taken; the scene grid's 60 came from reading the
  32px and 50px rows above the first card. Raised by scenegrid-fixes-2.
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

## Environment notes (not Refract's, so a reviewer does not re-find them)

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

