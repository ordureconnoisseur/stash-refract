# stats-caption build log

Branch `stats-caption` from `entity-pages` 4ba714a. The author, in a window
about 613px wide: "that details thing saying how many videos, is styled
differently and spaced badly". One page (Luna Star, 24 scenes): a pill
centred under the toolbar, no "40 per page". Many pages: the same pill left
at the gutter with "40 per page" right.

## Rig

Probe port 9247 (copies of `tools/measure/probe.js` and `stamped.sh`),
`PROBE_LANE=stats-caption`, one prescript `scratchpad\pre-all.js` (error
capture plus the write guard). Before: through the auth proxy on :9998,
which serves the deployed theme; the deployed `refract.js`, `04`, `09` and
`12` were checked identical to 4ba714a with `\r` stripped from both sides.
After: through `scratchpad\subproxy.js` on :9996, which forwards to :9998 and
substitutes `/plugin/refract/css` and `/plugin/refract/javascript` from this
worktree (the phone-sheet lane's recipe), so no dev plugin folder was
created and nothing was written to the deploy directory. 390 is mobile
emulation; every other width is a desktop window (`PROBE_NO_MOBILE=1`).

Cases: A `/scenes` (134,902, many pages), B the author's Luna Star URL (24,
one page), C Aaliyah Hadid (66, two pages), D `/scenes?q=zzqqxxnomatch`
(zero), E `/performers` (1,277), F `/performers?q=luna` (20), G `/images`
(396,854), H `/images?q=luna star` (11), I `/galleries` (6,649), J
`/galleries?q=luna` (32), K performer 26 scenes tab (24, one page), L performer 201 scenes tab (66, two pages); K and L are the performer-sweep F1 regression check.

"align" is the caption box against the search field (L = its left minus
the field's left) and the toolbar's centre; "gap to toolbar" is caption top
minus toolbar bottom; "per page" is the container's computed `::after`
content with the row displayed.

## Before (4ba714a, deployed)

| w | case | pagers | tag | caption rect (x,y,w,h) | shown | font | fill | radius | pad | row justify | align | gap to toolbar | per page |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 390 | /scenes (many pages) | 2 | hide | 26, 74, 214.2, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /scenes Luna Star (1 page) | 0 | - | 100.28, 67, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 77.78) | 0 | no |
| 390 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 26, 74, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /scenes no match (0) | 0 | - | 159.53, 67, 76.52, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 137.03) | 0 | no |
| 390 | /performers (many) | 2 | hide | 26, 74, 66.64, 14 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /performers q=luna (1) | 0 | - | 153.31, 67, 88.95, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 130.81) | 0 | no |
| 390 | /images (many) | 2 | hide | 26, 74, 164.45, 34 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /images q=luna star (1) | 0 | - | 81.98, 67, 231.61, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 59.48) | 0 | no |
| 390 | /galleries (many) | 2 | hide | 26, 74, 71.48, 14 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /galleries q=luna (1) | 0 | - | 153.73, 67, 88.11, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 131.23) | 0 | no |
| 390 | performer 26 scenes tab (1) | 0 | - | 94.28, 1768.03, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 68.78) | 0 | no |
| 390 | performer 201 scenes tab (2) | 2 | hide | 29, 1791.39, 169.33, 18 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes (many pages) | 2 | hide | 26, 115.75, 214.2, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes Luna Star (1 page) | 0 | - | 211.78, 108.75, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 189.28) | 0 | no |
| 613 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 26, 115.75, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes no match (0) | 0 | - | 271.03, 108.75, 76.52, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 248.53) | 0 | no |
| 613 | /performers (many) | 2 | hide | 26, 115.75, 66.64, 14 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /performers q=luna (1) | 0 | - | 264.81, 108.75, 88.95, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 242.31) | 0 | no |
| 613 | /images (many) | 2 | hide | 26, 115.75, 164.45, 34 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /images q=luna star (1) | 0 | - | 193.48, 108.75, 231.61, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 170.98) | 0 | no |
| 613 | /galleries (many) | 2 | hide | 26, 115.75, 71.48, 14 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /galleries q=luna (1) | 0 | - | 265.23, 108.75, 88.11, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 242.73) | 0 | no |
| 613 | performer 26 scenes tab (1) | 0 | - | 205.78, 1509.38, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 180.28) | 0 | no |
| 613 | performer 201 scenes tab (2) | 2 | hide | 29, 1532.73, 169.33, 18 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes (many pages) | 2 | hide | 26, 115.75, 214.2, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes Luna Star (1 page) | 0 | - | 308.78, 108.75, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 286.28) | 0 | no |
| 807 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 26, 115.75, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes no match (0) | 0 | - | 368.03, 108.75, 76.52, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 345.53) | 0 | no |
| 807 | /performers (many) | 2 | hide | 26, 115.75, 66.64, 14 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /performers q=luna (1) | 0 | - | 361.81, 108.75, 88.95, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 339.31) | 0 | no |
| 807 | /images (many) | 2 | hide | 26, 115.75, 164.45, 34 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /images q=luna star (1) | 0 | - | 290.48, 108.75, 231.61, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 267.98) | 0 | no |
| 807 | /galleries (many) | 2 | hide | 26, 115.75, 71.48, 14 | yes | 11.2px 400 | none | 9999px | 0px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /galleries q=luna (1) | 0 | - | 362.23, 108.75, 88.11, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 339.73) | 0 | no |
| 1440 | /scenes (many pages) | 2 | hide | 1202.86, 125.25, 213.25, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 819.72) | -1.89 | no |
| 1440 | /scenes Luna Star (1 page) | 0 | - | 1219.95, 125.25, 196.16, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 810.66) | -1.89 | no |
| 1440 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 1223.33, 125.25, 192.78, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 814.03) | -1.89 | no |
| 1440 | /scenes no match (0) | 0 | - | 1374.11, 125.25, 42, 3.08 | yes | 0px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 947.81) | -1.89 | no |
| 1440 | /performers (many) | 2 | hide | 0, 0, 0, 0 | no | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | - | - | no |
| 1440 | /performers q=luna (1) | 0 | - | 678.31, 137.14, 88.95, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 254.92) | 10 | no |
| 1440 | /images (many) | 2 | hide | 0, 0, 0, 0 | no | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | - | - | no |
| 1440 | /images q=luna star (1) | 0 | - | 606.98, 137.14, 231.61, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 179.83) | 10 | no |
| 1440 | /galleries (many) | 2 | hide | 0, 0, 0, 0 | no | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | - | - | no |
| 1440 | /galleries q=luna (1) | 0 | - | 678.73, 137.14, 88.11, 25.09 | yes | 14px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 251.58) | 10 | no |
| 1440 | performer 26 scenes tab (1) | 0 | - | 619.28, 910.55, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 215.98) | 10 | no |
| 1440 | performer 201 scenes tab (2) | 2 | hide | 0, 0, 0, 0 | no | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | - | - | no |

Shots: `shots/before-B-613.png` (the author's one-page case: pill centred,
flush on the toolbar, no per-page), `shots/before-A-613.png` (the author's
many-page case), `shots/before-A-1440.png`, `shots/before-B-1440.png`,
`shots/before-F-1440.png` (one-page /performers: centred 14px pill),
`shots/before-H-390.png` (one-page /images: centred two-line pill).

What the table says, in four findings:

1. Below 901 every caption rule in `12_mobile.css` was keyed on
   `.pagination-index-container[data-pager-row="hide"]`. `initFloatingPager`
   writes that tag only when there is a `.pagination` to hide, and Stash's
   `Pagination` returns a bare `<div />` when `totalPages <= 1`
   (`List/Pagination.tsx`), so a one-page or zero-result list was never
   tagged and fell through to `04_filters.css`'s default: a centred pill,
   flush on the toolbar (gap 0 against 7), with no per-page. The per-page
   text was already written on the untagged container (refract.js reads the
   container, not the tag: `data-per-page="40 per page"` on B-613); only the
   `::after` that shows it was keyed off.
2. Below 901 the tier also stripped the pill on every route but /scenes, so
   many-page /performers, /images and /galleries read as bare 11.2px text
   while /scenes read as a pill, and the same routes on one page read as a
   14px pill. /images many-page was two lines, 34px tall.
3. On one page, Stash's empty `<div />` is a flex item: once the row is a
   space-between row it takes the first slot and pushes the caption to the
   middle (x 176.8 at 613 on the first after-run, against 26), and in the
   centred default it shifts the pill 2.8px right through the row's gap.
4. At 901 and above /scenes had one recipe at every page count (right, the
   accent-rule caption, keyed on the route, not the tag) except zero
   results, where the caption collapsed to a bare 42 x 3 underline with no
   words (`font-size: 0` with no overlay to restore it). /performers,
   /images and /galleries showed NO caption on many pages (the pager hide
   swallowed the row, the fault 04 already documents and fixed for /scenes
   only) and a centred 14px pill on one page.

## Decision: alignment and recipe

Narrow (below 901: the author's 613 window and the phone): left on the
search field's edge with "N per page" right, in the house readout pill.
DESIGN_SYSTEM 6.7 makes the pill the readout form ("readouts first and
controls second"), 12_mobile's own caption rule already anchored the count
to the search field, and the many-page placement is the one the narrow tier
has shipped longest and the one the author compared against. Centring it
would put a readout on the axis the toolbar's controls use and split it
from the per-page it pairs with.

Wide (901 and above): the /scenes recipe unchanged, extended to the other
top-level list routes (`:is()` carries the same (0,1,0) the lone route class
did, so /scenes is byte-identical). One placement at every page count means
showing the caption or hiding it on every list; hiding Stash's own count is
P6, and /scenes already proved the slot works on this toolbar.

"N per page" above 900 is NOT added. At that width the page-size select is
in the toolbar reading "40", so the read-out would print a value the control
beside it already shows; below 901 the select moves into the list sheet and
the caption is the only place the value is visible. This keeps /scenes 1440
multi-page byte-identical, as the brief asked.

Zero results keep Stash's own caption text ("0-0 of 0") in the same pill
and placement; the grid's empty state is Stash's (6.22: nothing is designed
there yet), untouched.

## Changes (376762c, f9aa145)

`css/12_mobile.css`, the caption block in the `max-width: 900px` tier:
- every `[data-pager-row="hide"]` became `:not([data-pager-row="float"])`,
  which matches the tagged and the untagged row at the same (0,1,0), so the
  many-page cascade keeps its specificity;
- `align-items: center` (the per-page line sat 3.8px above the pill's text);
- `cursor: pointer` only on the tagged row, since the click scrolls to a
  pager a one-page list does not have;
- the route exclusion and the de-chroming rule are gone: every route takes
  04's chip at `--fs-sm`, 21.59px tall, and may shorten with an ellipsis
  rather than push the per-page off the row;
- performer-sweep F1 (the count, once) kept at (0,8,1), now without the
  /scenes exclusion because /scenes needs it too once the size rule covers
  it;
- the /images second-line rules moved to 04 (below).

`css/04_filters.css`:
- `.pagination-index-container > div:empty:not([class])` hidden globally
  (finding 3);
- the /images stats join the count on ONE line at every width (no
  parentheses, a middle dot before each value), so the caption can be one
  pill;
- the wide recipe's three selectors take `:is()` over the seven top-level
  list routes; a caption with no refract overlay reads Stash's own text at
  `--fs-xs` (fixes the zero-result stub and gives the other routes their
  words); /images stats at `--fs-xs` there.

No refract.js change.

## After (this branch, through the substituting proxy)

| w | case | pagers | tag | caption rect (x,y,w,h) | shown | font | fill | radius | pad | row justify | align | gap to toolbar | per page |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 390 | /scenes (many pages) | 2 | hide | 26, 74, 215.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /scenes Luna Star (1 page) | 0 | - | 26, 74, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 26, 74, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /scenes no match (0) | 0 | - | 26, 74, 65.64, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /performers (many) | 2 | hide | 26, 74, 88.23, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /performers q=luna (1) | 0 | - | 26, 74, 75.63, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /images (many) | 2 | hide | 26, 74, 280.72, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /images q=luna star (1) | 0 | - | 26, 74, 183.59, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /galleries (many) | 2 | hide | 26, 74, 93.08, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | /galleries q=luna (1) | 0 | - | 26, 74, 74.95, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | performer 26 scenes tab (1) | 0 | - | 29, 1552.31, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 390 | performer 201 scenes tab (2) | 2 | hide | 29, 1668.09, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes (many pages) | 2 | hide | 26, 115.75, 215.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes Luna Star (1 page) | 0 | - | 26, 115.75, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 26, 115.75, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /scenes no match (0) | 0 | - | 26, 115.75, 65.64, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /performers (many) | 2 | hide | 26, 115.75, 88.72, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /performers q=luna (1) | 0 | - | 26, 115.75, 75.63, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /images (many) | 2 | hide | 26, 115.75, 280.72, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /images q=luna star (1) | 0 | - | 26, 115.75, 183.59, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /galleries (many) | 2 | hide | 26, 115.75, 93.08, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | /galleries q=luna (1) | 0 | - | 26, 115.75, 74.95, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | performer 26 scenes tab (1) | 0 | - | 29, 1275.86, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 613 | performer 201 scenes tab (2) | 2 | hide | 29, 1348.27, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes (many pages) | 2 | hide | 26, 115.75, 215.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes Luna Star (1 page) | 0 | - | 26, 115.75, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 26, 115.75, 190.92, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /scenes no match (0) | 0 | - | 26, 115.75, 65.64, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /performers (many) | 2 | hide | 26, 115.75, 88.72, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /performers q=luna (1) | 0 | - | 26, 115.75, 75.63, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /images (many) | 2 | hide | 26, 115.75, 280.72, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /images q=luna star (1) | 0 | - | 26, 115.75, 183.59, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /galleries (many) | 2 | hide | 26, 115.75, 93.08, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 807 | /galleries q=luna (1) | 0 | - | 26, 115.75, 74.95, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | space-between | left (L 3.5) | 7 | "40 per page" |
| 1440 | /scenes (many pages) | 2 | hide | 1202.16, 125.25, 213.95, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 819.02) | -1.89 | no |
| 1440 | /scenes Luna Star (1 page) | 0 | - | 1219.95, 125.25, 196.16, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 810.66) | -1.89 | no |
| 1440 | /scenes Aaliyah Hadid (2 pages) | 2 | hide | 1223.33, 125.25, 192.78, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 814.03) | -1.89 | no |
| 1440 | /scenes no match (0) | 0 | - | 1329.95, 125.25, 86.16, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 903.66) | -1.89 | no |
| 1440 | /performers (many) | 2 | hide | 1306.27, 125.25, 109.84, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 906.13) | -1.89 | no |
| 1440 | /performers q=luna (1) | 0 | - | 1319.92, 125.25, 96.19, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 896.53) | -1.89 | no |
| 1440 | /images (many) | 2 | hide | 1109.98, 125.25, 306.13, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 682.83) | -1.89 | no |
| 1440 | /images q=luna star (1) | 0 | - | 1205.19, 125.25, 210.92, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 778.03) | -1.89 | no |
| 1440 | /galleries (many) | 2 | hide | 1302.23, 125.25, 113.88, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 875.08) | -1.89 | no |
| 1440 | /galleries q=luna (1) | 0 | - | 1320.69, 125.25, 95.42, 16.17 | yes | 10.08px 500 | gradient rule | 0px | 0px 0px 3.08px 42px | flex-end | right (L 893.53) | -1.89 | no |
| 1440 | performer 26 scenes tab (1) | 0 | - | 616.48, 816.67, 195.03, 21.59 | yes | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | centre (L 213.19) | 10 | no |
| 1440 | performer 201 scenes tab (2) | 2 | hide | 0, 0, 0, 0 | no | 11.2px 400 | rgba(255, 255, 255, 0.04) | 9999px | 2.8px 9.8px | center | - | - | no |

Every row at 390, 613 and 807 now reads: left at the search field's edge
(L 3.5), 7px under the toolbar, the same pill (fill, rim, 9999px radius,
2.8 x 9.8 padding, 11.2px text, 21.59 tall), justify space-between, and "40
per page" present, across one page, two pages, many pages, zero results and
every route including the entity scenes tabs. Every row at 1440 on the
list routes reads: right, 10.08px 500 caption with the accent rule, -1.89
against the toolbar, no per-page. Caption widths differ only with their
text. The entity tabs at 1440 are unchanged (see Left open). The entity
tabs' y differs between runs because the performer page above them loads
to different heights; the caption row itself is 7px under its toolbar in
every narrow run.

Author's cases at 613:

| | before | after |
|---|---|---|
| one page (B) | x 211.78 y 108.75, 195.03 x 21.59, centred, gap 0, no per-page | x 26 y 115.75, 195.03 x 21.59, left (L 3.5), gap 7, "40 per page" |
| many pages (A) | x 26 y 115.75, 214.2 x 21.59, left, gap 7, "40 per page" | x 26 y 115.75, 215.03 x 21.59, left, gap 7, "40 per page" |

A's width moved 0.83px because the library gained a scene between the runs
("134,902 ... 7h" became "134,903 ... 8h"); nothing else in its row changed.

Shots: `shots/after-B-613.png`, `shots/after-A-613.png`,
`shots/after-B-390.png`, `shots/after-A-390.png`, `shots/after-H-390.png`
(/images on one line), `shots/after-D-613.png` (zero results),
`shots/after-F-613.png`, `shots/after-F-1440.png` (/performers now carries
the caption), `shots/after-A-1440.png`, `shots/after-B-1440.png`,
`shots/after-C-1440.png`, `shots/after-F-613-light.png`.

### 1440 many-page /scenes, byte-identical

C-1440 (two pages, date sort, deterministic) and B-1440: container and
caption computed style, rect, overlay size and rect, gap to toolbar and gap
to grid are identical before and after (compared as JSON). Pixels in the
caption box differ by at most 8/255, all in the page's ambient background
below row 137 and also left of the caption's text (x 1200), so it is the
grid behind, not the caption. A-1440 differs only by the library's new
scene in the text.

### Regression checks

- performer-sweep F1: on the performer 26 and 201 scenes tabs at 390 and
  613 the caption span is `font-size: 0` and only the overlay reads ("24
  scenes · 20h 53m 1s · 17.6 GiB", "66 scenes · 1D 14h 6m · 36.9 GiB"),
  before and after: the count shows once.
- Floating pager: `pages` is 2 on every many-page row before and after, the
  top row still carries `data-pager-row="hide"`, and 09's rules were not
  touched.
- Contrast from pixels at 613: dark pill 5.79:1, light pill 6.44:1, light
  per-page 5.55:1.
- Zero page errors on every run, no dev plugin folder created, nothing
  written to the deploy directory.
- Gates: brace balance 211/211 (04) and 268/268 (12); no em dashes added.

## Left open

- Entity scenes tabs at 901 and above keep the ledger's existing fault: the
  caption is hidden on many pages and a centred pill on one page (K-1440,
  L-1440). The narrow tier now treats them like every list; the wide slot is
  the entity pages' layout decision. Ledger row updated.
- A zero-result /scenes list shows no message in the grid area, only the
  caption's "0-0 of 0". That is Stash's own state and 6.22 says nothing is
  designed there yet.
- Not exercised: /studios, /tags, /groups at 1440 (in the `:is()` list on
  the same toolbar and container path, not measured), lite mode, reduced
  transparency (the pill is 04's existing chip, unchanged in both).
