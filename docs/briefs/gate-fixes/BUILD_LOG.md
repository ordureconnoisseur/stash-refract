# Gate fixes, build log

Lane `gate-fixes`, worktree `stash-refract-gatefix`, from `entity-pages` at
`373851b`. Fixes four findings of the 1.25.0 ship gates report
(`docs/briefs/ship-gates-1250/REPORT.md` on the ship-gates lane): G4-1, G2-2,
G4-2, G1-2. No version bump, no deploy, nothing pushed, nothing written to
Stash (the shared `pre-all.js` swallows every mutation; the only one any run
attempted was stash-tv's `configurePlugin`).

Rig: a copy of `tools/measure/probe.js` on CDP port 9281 that also reads
`PROBE_EXTRA_PRESCRIPT` (comma-separated files appended after the shared
prescript) and emulates mobile below 600px. Two proxies on the auth proxy
(:9998): 9297 serves this worktree, 9298 serves `git archive 373851b`. Lane
prescripts pin a switch through the server pull: `pre-perfoff.js`
(`refract.ownPerformerPage` = "0"), `pre-studiooff.js`, `pre-sceneoff.js`,
`pre-light.js` (light mode, settings write blocked), `pre-shutdoor.js`
(ship-gates' ImageInput refusal), `pre-warn.js` (records `console.warn`).

## G4-1: theme performer page cut the name to one letter

Cause: `#performer-page .refract-ph .performer-head > h2` was one
unwrapping flex row in which only `.performer-name` could shrink
(`min-width: 0`, ellipsis); the disambiguation (Stash's 0.875em, 24.5px) and
three 44px icon buttons kept their widths. At 390 that left the name 24px
of its 93.

Fix (`css/08_misc_mid.css`): the row wraps, as the owned page's
`.refract-pr-title` already does; the name is `flex: 0 0 auto` with
`max-width: 100%` and `overflow-wrap: anywhere` (a name longer than the row
wraps inside it rather than truncating, since this band has no `title` to
carry the rest); the disambiguation is a qualifier, `--fs-lg`, weight 400,
`--text-muted`, as on the owned page.

Performers: 705 lilijunex (disambiguation "Amateur, 2023-"), 1233
Amouranth (none, four icons), 1354 your_submissive_doll (longest name, no
disambiguation), 916 Hairy Cherry (long disambiguation). Name width / its
scroll width; any clipped name is a fault.

| Case | 390 | 600 | 968 | 1440 |
|---|---|---|---|---|
| 705 before | 24/93 clipped, disamb. 24.5px on 2 lines | 93/93 | 93/93 | 93/93 |
| 705 after | 93/93, disamb. 135px 17.5px beside it, icons next line | 93/93 | 93/93 | 93/93 |
| 1233 before | 94/139 clipped ("Amou...") | 139/139 | 139/139 | 139/139 |
| 1233 after | 139/139, icons next line | 139/139 one line | 139/139 one line | 139/139 one line |
| 1354 after | 269/269 | 269/269 | 269/269 | 269/269 |
| 916 after | 158/158, disamb. beside | 158/158 | 158/158 | 158/158 |

Identical in light (24 runs): every after case unclipped. The disambiguation
colour went from `rgb(191,204,214)` (Stash's, nearly invisible on the light
band) to `--text-muted` (`rgba(0,0,0,0.65)` light, `rgba(255,255,255,0.55)`
dark). Document scroll width equals the viewport on every run. A performer
without a disambiguation is unchanged at 600, 968 and 1440; at 390 it was
also being truncated ("Amou...") and now reads in full with the icons on
the next line.

Found while checking 1440, also fixed: from 1401 to about 1600 the band's
seven action buttons (two of them plugin buttons) overflowed their `auto`
column leftwards and covered the name's icons. Measured by bounding-box
intersection of name/disambiguation/icon boxes with action buttons:

| Case | before | after |
|---|---|---|
| 705 at 1440, dark and light | 3 overlaps (Edit over link and Twitter) | 0, actions on 2 rows inside their column |
| 916 at 1440, dark and light | 5 overlaps | 0 |
| 916 at 1401 | 7 overlaps (Edit over the disambiguation) | 0 |
| 916 at 1600, 1920 | 0 | 0, unchanged one row |
| 1233, 1354 at 1440 | 0 | 0, unchanged one row |

Fix: `.refract-ph .details-edit` takes `flex-wrap: wrap` at every width (the
<=1400 layout already wrapped it).

## G2-2: Stash ID pills clipped mid-uuid

Cause, two parts. (1) The uuid link kept the base recipe's
`white-space: nowrap`, so the existing `overflow-wrap: anywhere` did nothing;
the pill's minimum was the whole uuid (232px) and the list took it as its
own, so on the tag page at 390 the list measured 233.6 in a 187px value
column and the band's `overflow: hidden` cut it. (2) The link is
`display: flex`, which never paints `text-overflow`, so the recipe's
ellipsis was never drawn anywhere; the scene panel's File Info cut its ids
at the pill edge at 1440 as well as 390.

Fix (`css/10_pills_badges.css`): the pill is `nowrap` (label chip on the
left at full height), the link may shrink and wraps (`white-space: normal`,
`overflow-wrap: anywhere`, left aligned), and the stash-ids list and rows
may be narrower than a pill. Line height stays at the recipe's 1, so a pill
that fits is the same height as before. The whole id is always on screen
and the link still goes to the stash-box page, so nothing needs a tooltip.

Link scroll width / client width; "clip" counts overflow-clipping ancestors
the pill runs past.

| Page | width | before | after |
|---|---|---|---|
| tag 67 (theme), dark and light | 390 | pills 233.6 wide, right 391 > band 363, clip 2 each | 187 wide, inside the column, 125/125, 3 lines, h 41 |
| tag 67 | 1440 | 232/232, h 20.5 | 232/232, h 20.5, unchanged |
| studio 19 (theme, studio page off), dark and light | 390 | 227.5 wide, right 385, clip 1 | 187 wide, 125/125, h 41 |
| studio 19 | 1440 | 226/226, h 21 | unchanged |
| scene 88438 (theme, File Info tab), dark and light | 1440 | 212/175 and 209/160, cut at the pill edge, no ellipsis | 175/175 and 160/160, 2 lines, h 29 |
| scene 88438 | 390 | 212/212 and 209/198 (second cut) | 212/212 one line, 198/198 on 2 lines |
| tag 67 edit form | 390, 1440 | 214/214, 209/209 | unchanged |
| performer 705 (theme read-out tiles) | 390, 1440 | endpoint chips 56/56, 50/50 | unchanged |
| performer 705, studio 19 (owned pages), group 1 | both | no stash ID pills rendered | same |

Breaks fall at hyphens where line breaking allows (tag page:
`b70c78b7-a25a-` / `4c82-9929-` / `591a5795b54d`); where it does not, between
characters (scene at 1440: `...-ac86-e536` / `572f0896`). Either way the full
id is shown.

## G4-2: "undefined" at the end of a bundle warning

`warnOnce(what, err?)` always called `console.warn(prefix + what, err)`.
Fixed in `pages-create`, and in `pages` and `pages-scene`, which had the
same helper and call sites without an error (the studio, tag and group
bundles were already fixed). Live, with the ImageInput door shut on
`/performers/new`:

- before: `[refract-create] Stash v0.31.1 did not hand /performers/new over (no ImageInput on its create form); Stash's own form is left as it is | undefined` (2 arguments)
- after: the same message, 1 argument, no "undefined"

The three dists were rebuilt (`npm run build`, toolchain first proven by
rebuilding unchanged sources to bytes equal to the committed dists, line
endings aside), then rebuilt again after commit: all three equal the
committed files under `git diff --ignore-cr-at-eol`, and the line-ending-only
working copies were restored with `git checkout`.

## G1-2: em dashes

- `refract.yml` line 52 (the report said ~31), the accent setting
  description: "Pick the theme accent. Refract injects a swatch picker here."
- `README.md`: all 32 lines (33 dashes) rewritten with a colon, comma,
  parentheses or a new sentence; lines that would then have carried two
  colons were reworded instead.
- Sweep of the shipped set (`refract.js`, `refract.yml`, `css/*.css`,
  `README.md`, the 20 files of the ten `*/dist` folders): 0 literal U+2014
  left, in strings or comments. Escaped forms: `\u2014` appears 3 times,
  each inside the same career-length parsing regex
  (`/^(\d{4})\s*[-\u2013\u2014]?\s*(\d{4})?$/`) in `refract.js`,
  `grid/dist/refract-grid.js` and `pages-front/dist/refract-front.js`. It
  matches user data and is never displayed, so it stays. No `&mdash;`.
  En dashes (out of scope) remain on 5 README lines, 11 `refract.js` lines and 14 css lines.

## Checks

- `node --check refract.js` and the three rebuilt dists: clean.
- `bash tools/lint/run.sh`: exit 0.
- CSS brace balance: `08_misc_mid.css` 1152/1152, `10_pills_badges.css` 25/25.
- Rebuilt dists equal committed (see G4-2).
- Attribution grep on `git log 373851b..gate-fixes`: 0.
- No page error on any run; the only console error is the known swallowed
  `configurePlugin`.

## Frames (`shots/`)

- `g41-name-390-dark.png`, `g41-name-390-light.png`: before/after 705 and
  1233, after 1354 and 916.
- `g41-name-600-dark-light.png`, `g41-name-968-dark-light.png`: the same row
  at 600 and 968.
- `g41-row-1440-dark-light.png`: the action row over the name icons at 1440,
  before/after, dark and light, and 1233 unchanged.
- `g41-row-1401-1920.png`: 916 at 1401 before/after, 1600 after.
- `g22-pills-390.png`: tag 67 at 390, before/after, dark and light.
- `g22-pills-studio-scene-390.png`: studio 19 (theme page) at 390.
- `g22-pills-scene.png`, `g22-pills-scene-390.png`: scene File Info at 1440
  (dark and light) and 390.
- `g22-pills-1440-unchanged.png`: tag 67 at 1440, before/after.
