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
- **`grid-entities` partial-row centring**: mirror `rowOriginX` from
  `grid/src/layout.ts` (sent to the entitygrids-fixes lane; confirm on
  merge).
