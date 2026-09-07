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
- **Performer page More actions door.** Should take the `useHandBack`
  signal (Stash's `.detail-header.edit` class arriving then leaving) that
  the tag and group pages use, instead of ending on the next navigation
  with an explicit return control. `pages-tag/src/useHandBack.ts` is
  written to be copied verbatim. Raised by the taggroup-fixes lane.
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

