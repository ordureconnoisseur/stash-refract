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
- **Performer and entity grid canvases are the viewport's height**, so
  tier halos are clipped above the first row the way the scene grid's
  were (fixed there with a 60px vertical bleed, scenegrid-fixes F4).
  Mirror the bleed. Raised by the scenegrid-fixes lane.
- **Performer grid drops the favourite vignette under reduced motion**
  where `03_cards.css` keeps it static (grid-fixes-2 shows the heart at
  rest instead; the two now say the same thing differently). Decide one
  answer. Raised by the scenegrid-fixes lane.
- **`docs/briefs/owned-scenegrid/BUILD_LOG.md` says Advanced Rating is
  not installed here**; it is, and renders on every DOM card. Correct the
  log's environment section.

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
- **`stash-tv` writes `ConfigurePlugin` app-state on every page load**; the
  write guard swallows it, which is the "swallowed: 1" every smoke run
  reports.

