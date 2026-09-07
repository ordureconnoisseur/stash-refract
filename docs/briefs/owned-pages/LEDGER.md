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
  the DOM's own badge. What the fixture found first was a theme defect,
  which is NOT closed and is the overseer's: `03_cards.css` pins the
  banner to a card's top-left for performer, scene and studio cards and
  `08_misc_mid.css` pins the image card's pill, so a rated GALLERY or
  GROUP card keeps Stash's diagonal-ribbon geometry (`left: -48px`,
  `rotate(-36deg)`) under Refract's 4rem star and the badge hangs outside
  the card, clipped to a sliver. Two selectors added to the existing
  position rule fix it; until they are, the canvas draws the badge where
  the theme means it and the DOM card does not.
- **Performer and entity grid canvases are the viewport's height**, so
  tier halos are clipped above the first row the way the scene grid's
  were (fixed there with a 60px vertical bleed, scenegrid-fixes F4).
  Mirror the bleed. Raised by the scenegrid-fixes lane.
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
  `grid-entities/plate.ts`; `grid/` and `grid-scenes/` bake the same way
  and have not been checked. Raised by the entitygrids-fixes-2 lane.
- **A gallery or image card's studio overlay flips its ink with the
  mode.** Measured on `/studios/1026/galleries`: `rgba(255,255,255,0.85)`
  in dark and `rgba(0,0,0,0.85)` in light, both with a black `0 0 3px`
  shadow, over a photograph. 3.1 rule 4 says text on ARTWORK keeps its
  own light ink and a dark shadow and never joins the flipping token.
  The canvas reproduces the DOM rather than diverging from it, so fixing
  the rule fixes both. Raised by the entitygrids-fixes-2 lane.
- **The entity grid's hover glow is one blur where the CSS is two
  shadows with spread** (`0 0 40px 6px` and `0 0 90px 18px` on
  `.grid-card:hover`). Measured just outside a hovered studio card's
  right edge: the DOM lifts the gutter to 26 to 31 and the canvas reads
  14. Raised by the entitygrids-fixes-2 lane.
- **Performer grid drops the favourite vignette under reduced motion**
  where `03_cards.css` keeps it static (grid-fixes-2 shows the heart at
  rest instead; the two now say the same thing differently). Decide one
  answer. Raised by the scenegrid-fixes lane.
- **`docs/briefs/owned-scenegrid/BUILD_LOG.md` says Advanced Rating is
  not installed here**; it is, and renders on every DOM card. Correct the
  log's environment section.

## Environment notes (not Refract's, so a reviewer does not re-find them)

- **`stashUserscriptLibrary7dJx1qPFork` throws twice on every scene route**
  (`data.data.findScene.performers is not iterable`, its line 898): its
  fetch hook iterates performers on any response carrying `findScene`, and
  a plugin on this Stash queries a scene without them. Present with the
  owned scene switch off and on. Refract's own transport is XHR and is not
  the sender (refract-cards and stashScribe both query `findScene` over
  fetch and are the candidates).
- **`stash-tv` writes `ConfigurePlugin` app-state on every page load**; the
  write guard swallows it, which is the "swallowed: 1" every smoke run
  reports.

