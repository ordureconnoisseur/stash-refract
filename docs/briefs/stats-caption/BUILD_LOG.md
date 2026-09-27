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
`/galleries?q=luna` (32).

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
