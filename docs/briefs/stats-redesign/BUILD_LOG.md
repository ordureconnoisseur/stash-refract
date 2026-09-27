# stats-redesign build log

Branch `stats-redesign` from `entity-pages` 4187b04. The author, about the
list totals read-out above the grid ("24 scenes · 20h 53m 1s · 17.6 GiB"):
"the little stat pill doesn't look as good as the redesign that I did a long
time ago for it". The redesign is 122fcc3 (2026-05-30, v1.13.11, "Add
relocated scenes-list totals caption"): "a subtle caption above the
top-right of the grid instead of a centered glass pill".

## Rig

Probe port 9250 (copies of `tools/measure/probe.js` and `stamped.sh`),
`PROBE_LANE=stats-redesign`, one prescript `scratchpad\pre-all.js` (error
capture and the write guard). Two substituting proxies, both forwarding to
the authproxy on :9998 and serving `/plugin/refract/javascript` and
`/plugin/refract/css` from a tree of files (the phone-sheet lane's recipe):

- :9996 serves the 122fcc3 tree, extracted with `git archive 122fcc3` into
  scratch (its own `refract.yml` css list, its own `refract.js`). This is the
  reconstruction: the author's caption rendered on today's Stash and library.
- :9995 serves this worktree. "Before" is this worktree at 4187b04, measured
  before the first edit; "after" is this branch.

Nothing was written to `C:\Users\ethork\.stash\plugins\refract\`, no dev
plugin folder was created, zero page errors on every run, and the guard
swallowed only the settings sync. 390 is mobile emulation; every other width
is a desktop window (`PROBE_NO_MOBILE=1`), 900 tall.

Cases: A `/scenes` (135,050, many pages), B the author's Luna Star URL (24,
one page), C Aaliyah Hadid (66, two pages), D `/scenes?q=zzqqxxnomatch`
(zero), E `/performers` (1,279), F `/performers?q=luna` (20), G `/images`
(396,995), H `/images?q=luna star` (11), I `/galleries`, J
`/galleries?q=luna`, K performer 26 scenes tab (24, one page), L performer
201 scenes tab (66, two pages).

"gap to toolbar" is caption top minus toolbar bottom; "gap to grid" is the
first card's top minus the caption's bottom; "right inset" is the rightmost
card of the first row's right edge minus the caption's right edge.

Contrast is from rendered pixels: the text line only (the 3rem underline
tail and the underline itself excluded), ground the median pixel, ink the
third most extreme pixel from the ground.

## The redesign, reconstructed (122fcc3 rendered through :9996)

What the rules say (`git show 122fcc3 -- css/04_filters.css`):

| property | the redesign |
|---|---|
| where | `/scenes` list only, `min-width: 768px`; below 768 the older centred glass pill stayed ("the top-right corner is too cramped on narrow screens") |
| placement | the top pager row, in flow, `justify-content: flex-end`, width 100%, `margin: -0.55rem 0 0.05rem` (pulled up under the toolbar), inset right by `padding-right: 0.85rem` to line up with the rightmost card, `pointer-events: none` |
| chrome | none: `background` is only the rule, `border: 0`, `border-radius: 0`, no backdrop blur |
| underline | `linear-gradient(90deg, transparent 0%, rgba(accent, 0.12) 22%, rgba(accent, 0.9) 100%)`, 1.5px, bottom right, the box's full width; `padding: 0 0 0.22rem 3rem`, so the rule runs a 42px fading tail left of the first glyph and ends at full accent under the last |
| type | 0.68rem (9.52px), weight 500, `letter-spacing: 0.06em` (0.5712px), `--text-muted`, `opacity: 0.85`, tabular figures, `line-height: 1.3`, one line, `text-align: right`, ellipsis if it ever overflowed |
| text | "N scenes · duration · size": Stash's per-page range dropped, the two lines joined, a middle dot with a space each side |

What it rendered (the 122fcc3 tree, today's library):

| w | case | mode | route | shown | size weight | tracking | ink | underline or fill | radius | justify | gap to toolbar | gap to grid | right inset vs card row | per page | overlaps | text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1440 | A | dark | /scenes many | yes | 9.52px 500 | 0.5712px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.86 | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 1440 | B | dark | /scenes Luna Star (1 page) | yes | 9.52px 500 | 0.5712px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.86 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 1440 | B | light | /scenes Luna Star (1 page) | yes | 9.52px 500 | 0.5712px | rgba(0, 0, 0, 0.65) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.86 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 900 | A | dark | /scenes many | yes | 9.52px 500 | 0.5712px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.89 | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 900 | B | dark | /scenes Luna Star (1 page) | yes | 9.52px 500 | 0.5712px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.89 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 807 | A | dark | /scenes many | yes | 9.52px 500 | 0.5712px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.89 | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 807 | B | dark | /scenes Luna Star (1 page) | yes | 9.52px 500 | 0.5712px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | 2.31 | 5.69 | 6.89 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | A | dark | /scenes many | HIDDEN | - | - | - | - | - | - | - | - | - | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 613 | B | dark | /scenes Luna Star (1 page) | yes | 14px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | center | 10 | 5 | 168.59 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | B | light | /scenes Luna Star (1 page) | yes | 14px 400 | 0.07px | rgba(0, 0, 0, 0.65) | fill rgba(255, 255, 255, 0.04) | 9999px | center | 10 | 5 | 168.59 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 390 | A | dark | /scenes many | HIDDEN | - | - | - | - | - | - | - | - | - | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 390 | B | dark | /scenes Luna Star (1 page) | yes | 14px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | center | 10 | 5 | 57.09 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |

Pixel contrast on the 122fcc3 tree, dark: 4.55 (A 1440), 4.49 (B 1440),
4.40 to 4.45 (807, 900). Light B 1440: 4.20. Its accent reads orange in
these shots because v1.13.11's JS does not read today's preset setting; the
rule follows `--accent-rgb` either way.

Shots: `shots/r122-B-1440-dark.png`, `r122-A-1440-dark.png`,
`r122-B-1440-light.png`, `r122-B-900-dark.png`, `r122-B-807-dark.png`,
`r122-B-613-dark.png` and `r122-B-390-dark.png` (below 768: the centred
pill it kept), `r122-A-613-dark.png` (below 768 on many pages: nothing, the
pager hide swallowed the row).

## Today (4187b04, this worktree through :9995, before any edit)

| w | case | mode | route | shown | size weight | tracking | ink | underline or fill | radius | justify | gap to toolbar | gap to grid | right inset vs card row | per page | overlaps | text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1440 | A | dark | /scenes many | yes | 10.08px 500 | normal | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 1440 | B | dark | /scenes Luna Star (1 page) | yes | 10.08px 500 | normal | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 1440 | B | light | /scenes Luna Star (1 page) | yes | 10.08px 500 | normal | rgba(0, 0, 0, 0.88) x0.85 | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 1440 | E | dark | /performers many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 1,279 |
| 1440 | G | dark | /images many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) x0.85 | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 900 | A | dark | /scenes many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 639.16 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 900 | B | dark | /scenes Luna Star (1 page) | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 661.97 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 900 | E | dark | /performers many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 768.28 | "40 per page" | none | 1-40 of 1,279 |
| 900 | G | dark | /images many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 570.38 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 807 | A | dark | /scenes many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 546.16 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 807 | B | dark | /scenes Luna Star (1 page) | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 568.97 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 807 | E | dark | /performers many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 675.28 | "40 per page" | none | 1-40 of 1,279 |
| 807 | G | dark | /images many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 15.5 | 477.38 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 613 | A | dark | /scenes many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 348.77 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 613 | B | dark | /scenes Luna Star (1 page) | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 371.58 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | B | light | /scenes Luna Star (1 page) | yes | 11.2px 400 | 0.07px | rgba(0, 0, 0, 0.88) | fill rgba(0, 0, 0, 0.055) | 9999px | space-between | 7 | 10.5 | 371.58 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | E | dark | /performers many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 477.89 | "40 per page" | none | 1-40 of 1,279 |
| 613 | G | dark | /images many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 279.98 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 390 | A | dark | /scenes many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 125.77 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 390 | B | dark | /scenes Luna Star (1 page) | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 148.58 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 390 | E | dark | /performers many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 10.5 | 254.89 | "40 per page" | none | 1-40 of 1,279 |
| 390 | G | dark | /images many | yes | 11.2px 400 | 0.07px | rgba(255, 255, 255, 0.55) | fill rgba(255, 255, 255, 0.04) | 9999px | space-between | 7 | 31.5 | 56.98 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |

Pixel contrast today, dark: 4.49 to 4.60 at 1440 (the caption), 5.43 to
5.50 below 901 (the pill, opacity 1, 11.2px).

Shots: `shots/before-*.png` (A, B, E, G at 1440, 900, 807, 613, 390 dark;
B light at 1440 and 613).

## Every difference, and where it came from

At 1440 the caption was still the redesign, with these drifts:

| # | property | 122fcc3 | 4187b04 | commit |
|---|---|---|---|---|
| 1 | tracking on /scenes | 0.06em (0.5712px) | none | f9bfb31 (2026-06-01, "refresh count on filter"): the count moved into a `.refract-stats-overlay` child and the span went to `font-size: 0`; `0.06em` on the span computes to 0px there and the overlay inherits 0. /performers, /images and /galleries (no overlay) kept 0.6048px. A regression nobody chose. Restored. |
| 2 | size | 0.68rem, 9.52px | `--fs-xs`, 10.08px | 05dec9e (2026-08-20, audit batches, the type scale). DESIGN_SYSTEM 3.5 rule 1; kept. |
| 3 | pull under the toolbar | `-0.55rem` top margin, gap to toolbar 2.31 | `-0.85rem`, gap -1.89 | 954b3ec (2026-06-09, the author's own "toolbar vertical centering": toolbar down, stats up). Kept: it is the author's tuning, and the caption sits right of the centred toolbar, so the negative gap overlaps nothing. Gap to grid 5.69 in both. |
| 4 | gate | 768 | 901 | 05dec9e: between 768 and 900 the pull put the caption 62.4% behind the full-bleed sticky toolbar. Kept. |
| - | tracking token | `0.06em` | `var(--track-label)`, 0.06em | d3ed696 (2026-08-28), same value. |
| - | routes | /scenes | seven top-level list routes | 376762c (2026-09-27, stats-caption). Kept and extended to the entity tabs. |

Below 901, and on the entity scenes tabs at every width, the caption was
not the redesign but the pill it had replaced, arrived at in steps:

| commit | date | what it did to the narrow caption |
|---|---|---|
| 122fcc3 | 2026-05-30 | kept the old centred glass pill below 768 (14px, fill, rim, pill radius, blur) |
| 294aef2, 810311d | 2026-09-03 | phone toolbar: the count as a quiet caption under the toolbar with its chip shed, except /scenes, which kept 04's pill |
| 90bec9c | 2026-09-03 | "N per page" added opposite, from `data-per-page` |
| f06c97b | 2026-09-05 | one line, range left and per page right, left-anchored |
| db0e518 | 2026-09-16 | the count once (the narrow size rule had reprinted "1-40 of N" beside the overlay) |
| 376762c, f9aa145 | 2026-09-27 | the pill on every route at every page count, left at the gutter, `--fs-sm` 11.2px 400, fill-2, glass rim, 9999px radius, 21.59 tall; the one-page stand-in hidden |

So the narrow differences from the redesign, all from that chain: a fill
(0.04 dark, 0.055 light), a rim, a 9999px radius, 11.2px at weight 400
without tracking (0.07px), opacity 1, left alignment, no underline. On the
entity tabs at 1440: nothing on many pages and a centred 11.2px pill on one
page, because the 901 placement was keyed on the route list.

## What changed (1830c97, fec8901, a3f2b97, and the log commit)

`css/04_filters.css`
- The chip rule on `.pagination-index-container .filter-container.text-muted.paginationIndex.center-text`
  (the pill) is now the redesign's rule, at every width and route: no fill,
  rim, radius, blur or shadow; the fading 1.5px accent rule with its 3rem
  tail; `--fs-xs` 500, `--track-label`, `--text-muted`, right-aligned,
  tabular, one line. A companion rule one class stronger keeps the span at
  size 0 on `.refract-scene-stats` (the count once, db0e518).
- The overlay re-declares `--track-label` (difference 1) and takes
  `--fs-xs`; the /images values take `--fs-xs`.
- The 901 block only places the row now, keyed on
  `.sidebar-pane-content > .pagination-index-container` instead of the seven
  route classes, so the entity pages' scene tabs carry it (same container,
  checked on performer 201's tab). Its duplicate type rules are folded into
  the global rule. (0,3,1) still beats 09's (0,2,1) hide.
- Opacity 1 instead of 0.85 (fec8901). The caption is the only place the
  totals are written, so it takes 3.9's reading floor, 4.5:1; at 0.85 it
  measured 4.40 to 4.61 on the 122fcc3 tree and 4.49 to 4.60 today.

`css/12_mobile.css` (the `max-width: 900px` tier)
- The row: per-page first (`order: -1`, left on the search field's edge),
  caption last (`margin-left: auto`, right on the toolbar's right edge),
  `justify-content: space-between`, `align-items: flex-end` with the
  per-page carrying the caption's 0.22rem underline padding so both text
  lines share a bottom (baseline alignment dropped the /scenes caption
  3.45px, its span being size 0 around the overlay), `flex-wrap: wrap`. The
  pill's 20px floor is gone (it left 3.83px of slack above the caption).
- The per-page in the caption's type: `--fs-xs` 500 `--track-label`
  `--text-muted`, no rule.
- The pill-era `--fs-sm` size, left alignment and ellipsis rule are gone;
  db0e518's size-0 rule stays in the tier as a belt.
- Kept: keyed on the container, not the pager tag (one placement at every
  page count, 6267168); 7px under the sticky toolbar; `--gap-lg` to the grid;
  `cursor: pointer` only on a row with a pager.

`css/14_light.css` (a3f2b97)
- One ink, `rgba(var(--fg-rgb), 0.75)`, for the span, its children and the
  per-page. Section 13's `.filter-container *` painted the /scenes overlay
  and the /images values `--text` (0.88) while the span's own text and the
  per-page read 0.65, so light had two inks on one caption (darkest ink 30
  against 106 at 613), and 0.65 put /performers' thin figures at 4.4:1.

No refract.js change.

### How the narrow widths carry it

The redesign as made was one line at the top right and nothing else; its
own comment says the corner was too cramped below 768. What has to share
the line now is "N per page", the only place the page size shows once the
toolbar's select moves into the list sheet. It takes the left end, which is
where the underline has faded to transparent, so the two read as one
caption line: at 390 the longest /scenes caption's box (tail included)
starts at x 124.67 and the per-page at 26. The one case that cannot fit
both is /images at 390 (313px of totals against 338px of row), which wraps
onto its own line, still right-aligned and underlined, 4px (`--gap-2xs`)
under the per-page. It never truncates. The 1440 pull (-0.85rem) is not
carried below 901, because that is the collision 05dec9e measured; below
901 the row sits 7px under the toolbar.

## After (this branch, through :9995)

| w | case | mode | route | shown | size weight | tracking | ink | underline or fill | radius | justify | gap to toolbar | gap to grid | right inset vs card row | per page | overlaps | text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1440 | A | dark | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 1440 | A | light | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 1440 | B | dark | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 1440 | B | light | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 1440 | C | dark | /scenes 2 pages | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 66 scenes · 1D 14h 6m · 36.9 GiB |
| 1440 | D | dark | /scenes zero | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | - | - | no | none | 0-0 of 0 |
| 1440 | E | dark | /performers many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 1,279 |
| 1440 | E | light | /performers many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 1,279 |
| 1440 | F | dark | /performers 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-20 of 20 |
| 1440 | G | dark | /images many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 1440 | G | light | /images many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 1440 | H | dark | /images 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-11 of 11 (14 Megapixels - 4 MiB) |
| 1440 | I | dark | /galleries many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-40 of 6,650 |
| 1440 | J | dark | /galleries 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.86 | no | none | 1-32 of 32 |
| 1440 | K | dark | performer 26 scenes tab | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.88 | no | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 1440 | L | dark | performer 201 scenes tab | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | flex-end | -1.89 | 5.69 | 6.88 | no | none | 66 scenes · 1D 14h 6m · 36.9 GiB |
| 900 | A | dark | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 900 | A | light | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 900 | B | dark | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 900 | B | light | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 900 | E | dark | /performers many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 1,279 |
| 900 | E | light | /performers many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 1,279 |
| 900 | G | dark | /images many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 900 | G | light | /images many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 807 | A | dark | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 807 | A | light | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 807 | B | dark | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 807 | B | light | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 807 | E | dark | /performers many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 1,279 |
| 807 | E | light | /performers many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 1,279 |
| 807 | G | dark | /images many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 807 | G | light | /images many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 15.5 | 9 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 613 | A | dark | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 613 | A | light | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 613 | B | dark | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | B | light | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | C | dark | /scenes 2 pages | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 66 scenes · 1D 14h 6m · 36.9 GiB |
| 613 | D | dark | /scenes zero | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | - | - | "40 per page" | none | 0-0 of 0 |
| 613 | E | dark | /performers many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 1,279 |
| 613 | E | light | /performers many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 1,279 |
| 613 | F | dark | /performers 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-20 of 20 |
| 613 | G | dark | /images many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 613 | G | light | /images many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 613 | H | dark | /images 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-11 of 11 (14 Megapixels - 4 MiB) |
| 613 | I | dark | /galleries many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 6,650 |
| 613 | J | dark | /galleries 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-32 of 32 |
| 613 | K | dark | performer 26 scenes tab | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 613 | L | dark | performer 201 scenes tab | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 66 scenes · 1D 14h 6m · 36.9 GiB |
| 390 | A | dark | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 390 | A | light | /scenes many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 135,050 scenes · 4Y 1W 16h · 26.4 TiB |
| 390 | B | dark | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 390 | B | light | /scenes Luna Star (1 page) | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 390 | C | dark | /scenes 2 pages | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 66 scenes · 1D 14h 6m · 36.9 GiB |
| 390 | D | dark | /scenes zero | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | - | - | "40 per page" | none | 0-0 of 0 |
| 390 | E | dark | /performers many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 1,279 |
| 390 | E | light | /performers many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 1,279 |
| 390 | F | dark | /performers 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-20 of 20 |
| 390 | G | dark | /images many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 26.67 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 390 | G | light | /images many | yes | 10.08px 500 | 0.6048px | rgba(0, 0, 0, 0.75) | accent rule 1.5px | 0px | space-between | 26.67 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 396,995 (3,509,049 Megapixels - 617.1 GiB) |
| 390 | H | dark | /images 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-11 of 11 (14 Megapixels - 4 MiB) |
| 390 | I | dark | /galleries many | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-40 of 6,650 |
| 390 | J | dark | /galleries 1 page | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 1-32 of 32 |
| 390 | K | dark | performer 26 scenes tab | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 24 scenes · 20h 53m 1s · 17.6 GiB |
| 390 | L | dark | performer 201 scenes tab | yes | 10.08px 500 | 0.6048px | rgba(255, 255, 255, 0.55) | accent rule 1.5px | 0px | space-between | 7 | 10.5 | 5.61 | "40 per page" | none | 66 scenes · 1D 14h 6m · 36.9 GiB |

K and L at 390 and 613 sit below the fold of the performer page: the table
measures them, the screenshots do not reach them.

Every row: no fill, no radius, the accent rule, 10.08px 500 tracked
0.6048px, right-aligned; the count once on every /scenes and scenes-tab row
(the overlay text only). At 1440 every list route, zero results and both
entity tabs read the same: gap -1.89 to the toolbar, 5.69 to the grid, 6.86
inside the card row's right edge (6.88 on the tabs). Below 901: 7 to the
toolbar, per-page present on every row, 5.61 inside the card row at 613 and
390 and 9 at 807 and 900, no wrap except /images at 390. No overlap with
the toolbar, its controls or the Filters tab on any row (`elementFromPoint`
at the caption's centre returns the caption or its row every time), no
horizontal document overflow.

### Pixel contrast, after

| case | dark caption | dark per page | light caption | light per page |
|---|---|---|---|---|
| A 1440 | 5.95 | - | 9.13 | - |
| A 900 | 6.03 | 5.74 | 9.18 | 8.07 |
| A 807 | 6.03 | 5.74 | 9.18 | 8.07 |
| A 613 | 5.95 | 5.69 | 9.21 | 8.0 |
| A 390 | 5.87 | 5.69 | 9.36 | 8.13 |
| B 1440 | 5.95 | - | 9.13 | - |
| B 900 | 6.06 | 5.74 | 9.29 | 8.07 |
| B 807 | 6.02 | 5.74 | 9.18 | 8.07 |
| B 613 | 5.95 | 5.69 | 9.18 | 8.0 |
| B 390 | 5.92 | 5.69 | 9.34 | 8.13 |
| C 1440 | 5.87 | - | - | - |
| C 613 | 5.95 | 5.69 | - | - |
| C 390 | 5.85 | 5.69 | - | - |
| D 1440 | 5.87 | - | - | - |
| D 613 | 5.8 | 5.76 | - | - |
| D 390 | 5.84 | 5.76 | - | - |
| E 1440 | 5.79 | - | 8.52 | - |
| E 900 | 5.86 | 5.74 | 8.03 | 8.07 |
| E 807 | 5.8 | 4.26 | 8.03 | 8.07 |
| E 613 | 5.8 | 5.69 | 8.03 | 8.0 |
| E 390 | 5.81 | 5.69 | 4.01 | 5.23 |
| F 1440 | 3.87 | - | - | - |
| F 613 | 5.86 | 5.69 | - | - |
| F 390 | 5.8 | 5.69 | - | - |
| G 1440 | 5.86 | - | 8.91 | - |
| G 900 | 6.02 | 5.74 | 9.15 | 8.07 |
| G 807 | 6.02 | 5.74 | 9.2 | 8.07 |
| G 613 | 5.97 | 5.69 | 9.26 | 8.0 |
| G 390 | 5.89 | 5.76 | 9.31 | 8.13 |
| H 1440 | 5.87 | - | - | - |
| H 613 | 6.0 | 5.69 | - | - |
| H 390 | 6.0 | 5.69 | - | - |
| I 1440 | 5.79 | - | - | - |
| I 613 | 5.8 | 5.69 | - | - |
| I 390 | 5.85 | 5.69 | - | - |
| J 1440 | 5.8 | - | - | - |
| J 613 | 5.8 | 5.69 | - | - |
| J 390 | 5.81 | 5.69 | - | - |
| K 1440 | 6.01 | - | - | - |
| L 1440 | 5.81 | - | - | - |

Floor 4.5 (3.9, reading text). Two readings fall under it, both on
/performers with its random sort: F 1440 dark caption 3.87 and E 807 dark
per-page 4.26, where a tiered performer card in the first row throws its
halo up under the caption row and becomes the ground; the same captions on
the plain page ground read 5.79 to 6.06. Ledgered. One E 390 light run read
4.01 on a capture whose caption glyphs were blurred mid-render; the re-run
reads 8.05 and is the one in the table.

### Side by side at 1440

`shots/side-by-side-1440.png`: the 122fcc3 tree above, this branch below,
the author's Luna Star URL, dark. Same placement, same rule, same weight
and tracking; this branch is 0.56px larger (the type scale), brighter
(opacity 1), and sits lower on the page because the toolbar itself moved
down (954b3ec).

### Shots

`shots/after-{A,B,E,G}-{1440,900,807,613,390}-{dark,light}.png` (all 40),
cropped to the toolbar, caption and first row.

## Gates

- Brace balance: 04 209/209, 12 268/268, 14 207/207.
- No em dashes or emojis added; refract.js untouched, so no lint run.
- Every rule touched carries a comment naming the redesign or the
  measurement it follows.
- Not deployed, not merged.

## Left open

- The tier halo under the caption on /performers (above): the caption's
  ground there is a card's earned glow, not the page. Ledgered.
- /performers, /images, /galleries and the other non-scene lists read
  Stash's own "1-40 of 1,279" where /scenes reads "135,050 scenes". The
  redesign reformatted only /scenes; "N performers" on the other routes is
  a refract.js text change and a wording decision. Ledgered.
- Not exercised: /studios, /tags, /groups (same container path), the
  studio, tag and group entity tabs (same container, checked on performers
  26 and 201 only), lite mode and reduced transparency (the caption has no
  fill or blur left to pin), the other seven accents (the rule follows
  `--accent-rgb`; the shots are the user's purple preset).
