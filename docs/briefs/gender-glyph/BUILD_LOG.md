# gender-glyph build log

The author, looking at the WebGL performer grid (`/performers`,
`refract.webglPerformerGrid`), on the card for Mishelle Rios: "icon is female
when they are trans". Reproduced, fixed in `grid/src/plate.ts` and
`grid/src/back.ts`, proved against the DOM card at 1440.

Branch `gender-glyph`, worktree `C:\Users\ethork\Projects\stash-refract-gender`,
from `entity-pages` at `6267168`. Fix commit `d535e98`.

## The fault

Stash's `GenderIcon` maps MALE to faMars, FEMALE to faVenus, NON_BINARY to
faNonBinary and every other value (TRANSGENDER_FEMALE, TRANSGENDER_MALE,
INTERSEX) to faTransgenderAlt, and draws nothing with no gender. The theme's
list card keeps that svg in its name banner, and its dossier back clones it.

The canvas plate (`drawName`) and the canvas back (`drawGender`) each carried
their own copy of a different mapping, drawn as TEXT in "Segoe UI Symbol":
venus for TRANSGENDER_FEMALE, mars for TRANSGENDER_MALE, U+26A5 for NON_BINARY
and INTERSEX. So every performer who is not plain male or female wore the
wrong symbol on the canvas, front and back, and the home page's performer rows
(`pages-front`, which draws its cards with the same two functions) did too.
Colour was already right: it is keyed on the gender value, not the glyph.

## The fix

One table in `plate.ts`: the four Font Awesome paths (the same `d` Stash's svg
serves and refract.js's `REFRACT_GENDER_GLYPHS` carries), with the viewBoxes
STASH'S svg carries (venus and non-binary `0 0 384 512`, mars `0 0 512 512`,
transgender `0 0 576 512`), read off the live card. Not the tight viewBoxes of
refract.js's table: those belong to the performer page's header card; the
canvas sits beside the list card and must fit each path the way the list card
does. `fillGenderGlyph` draws a `Path2D` scaled by the slot over the larger
viewBox side and centred on the other, which is `xMidYMid meet` with FA's
`overflow: visible`. `genderGlyph` is Stash's mapping; `genderColour` is the
03_cards.css `color` table. The front runs it inside the unchanged
drop/white/colour chain in the unchanged slot (`glyphX`, centred on the name's
line box); the back calls the same helpers in its unchanged 1.18rem slot with
no chain. `nameX` and every banner constant are untouched.

Bundles rebuilt: `grid/dist/refract-grid.js`, `pages-front/dist/refract-front.js`.
`grid-entities`, `grid-scenes` and every `.css` rebuild byte-identical (with `\r`
stripped) and are not in the commit. Before the change a clean rebuild of all
four reproduced the committed and the deployed files byte for byte
(`refract-grid.js` `b8a2f3655fbd`).

### Other surfaces

| surface | draws a glyph? | carried the fault? |
|---|---|---|
| canvas performer grid, front (`grid/src/plate.ts`) | yes | **yes, fixed** |
| canvas performer grid, back (`grid/src/back.ts`) | yes | **yes, fixed** (own copy of the same mapping) |
| home page performer rows (`pages-front`) | yes, through `plate.ts` and `back.ts` | **yes, fixed by the shared fix**, dist rebuilt |
| performer page photo card (`pages/`) | no; its header card is refract.js's `refractGenderGlyphSvg` (DOM, Stash's mapping) | no |
| entity and scene grids | no | no |
| refract.js / css | the DOM side, correct | untouched |

## Rig

- Stash through the proxy on :9998, real database, read only. Probe port
  9248, `PROBE_LANE=gender-glyph`, private copies of `probe.js` and
  `stamped.sh`. One prescript path, `scratchpad\pre-all.js`, composed per run
  from: `mine-wins.js`, one locked seed (`refract.webglPerformerGrid` "1" or
  "0"; for the home runs `refract.ownFrontPage` "1" or "0"), `subst.js`, and
  the write guard. The only swallowed op in any run was a `configurePlugin`
  some plugin sends at boot; its Apollo error is the one console line every
  run shows. **0 page errors in every run.**
- One JS dev plugin `refract-zz-gender-dev` carrying `refract-grid.js` and
  `refract-front.js`; `swap.sh old|new` put either build in it, so before and
  after came through the same door. Every run reported
  `["refract-zz-gender-dev KEPT", "refract dropped"]` for PerformerCardGrid,
  FrontPage and FilteredRecommendationRow, and fetched the dev plugin's served
  script to confirm which build it was (the new one carries the transgender
  path, the old one does not). Removed at the end, `reloadPlugins` run; the
  plugin list is back to `refract`, `refract-cards`. The theme's deploy dir
  was never written. `{ configuration { ui } }` after the last run: 53
  `refract` keys, none `own*`, `webgl*` or `gender*`, accent `purple`.
- **The library has no MALE, TRANSGENDER_MALE or INTERSEX performer** (131
  TRANSGENDER_FEMALE, 1 NON_BINARY, 900 FEMALE, 247 none). `subst.js`
  answers three FEMALE performers with those genders in every GraphQL
  response the probe browser reads (Aaliyah Yasin as MALE, Abbie Sykes as
  TRANSGENDER_MALE, Abigaiil Morris as INTERSEX; on the home row Steph Wilde
  MALE, Serena Hill TRANSGENDER_FEMALE, Luna Colombiana NON_BINARY). The DOM
  card reads the same response, so both sides draw the substituted value.
  Marked `*` below. Nothing is written.
- Pages: `/performers?sortby=name&sortdir=asc` (first two rows),
  `/performers?q=Jessie%20Belle`, `/performers?q=Mishelle%20Rios`, and `/` for
  the home row, 1440 x 1000, dark.

### Measurement

Per the plate's own method (the comment that used to sit near line 871): the
DOM card's own `.gender-icon` box, read off the switch-off run (18.89 x 18.89 at
card-local 11.50, 8.17), cropped out of the switch-off shot and the same box
out of the switch-on shot (the canvas card lands on the same rect to 0.02px).
`ink` is pixels within 60 RGB of the gender's fill; `IoU` the overlap of the two
ink masks; `mad` the mean absolute RGB difference over the box.

## Before and after, card front, `/performers` at 1440

| gender | performer | DOM draws | canvas before | canvas after | ink DOM / before / after | IoU before -> after | mad before -> after |
|---|---|---|---|---|---|---|---|
| TRANSGENDER_FEMALE | Mishelle Rios | transgender | **venus** (text) | transgender | 119 / 105 / 118 | 0.266 -> **0.943** | 17.70 -> 2.41 |
| TRANSGENDER_MALE* | Abbie Sykes | transgender | **mars** (text) | transgender | 113 / 153 / 120 | 0.298 -> **0.664** | 23.41 -> 7.79 |
| INTERSEX* | Abigaiil Morris | transgender | **U+26A5** (text) | transgender | 109 / 96 / 112 | 0.171 -> **0.601** | 35.77 -> 13.67 |
| NON_BINARY | Jessie Belle | non-binary | **U+26A5** (text) | non-binary | 109 / 104 / 119 | 0.142 -> **0.854** | 26.52 -> 15.85 |
| FEMALE | Aaliyah Hadid | venus | venus (text) | venus (path) | 90 / 101 / 93 | 0.605 -> **0.906** | 8.50 -> 2.90 |
| FEMALE | Abriebaby | venus | venus (text) | venus (path) | 115 / 118 / 105 | 0.596 -> **0.692** | 10.93 -> 7.10 |
| MALE* | Aaliyah Yasin | mars | mars (text) | mars (path) | 95 / 142 / 106 | 0.500 -> **0.648** | 16.74 -> 12.00 |
| none | 1cunningkitten, 18yearoldsluttt, Abella Olsen, Abi Angel | nothing | nothing | nothing | 0 / 0 / 0 | - | unchanged |

Jessie Belle is a Legendary card with drifting hearts over the banner, which is
where her `mad` comes from. Abella Danger (Legendary) is left out: the DOM card
rests scaled to 281 x 421 and the canvas at 273 x 409, so the crop does not
line up on either build. The remaining IoU below 1 is ink-mask edge pixels and
a sub-pixel shift: by ink centroid the canvas glyph sits -0.10 to -0.33px from
the DOM's on the x.41 column, -0.83 to -1.13 on x.59, -0.63 on x.78, and the
name shows a comparable shift, so it reads as the card's placement rather than
the glyph (ledger row). The male mark was the worst of the plain two before:
the text mars carried 50% more ink than Stash's.

`shots/front-glyphs-dom-canvas-before-after.png`: per row, DOM and canvas on
the old build, then DOM and canvas on the new. `shots/mishelle-dom-canvasbefore-canvasafter.png`:
the reported card, DOM, canvas before, canvas after.

### What did not move

Canvas against canvas, old build against new, switch on, per card:

- Every card with a glyph changed only inside card-local x 0..53, y 0..50:
  the 18.89px glyph box at 11.49 plus its 16px colour gas. The name starts at
  card-local 35.98 on the DOM card and `nameX` is the same expression, so the
  name's own pixels right of the glyph's glow are unchanged and its x offset
  with them.
- Abi Angel, Adelineefoxxx and adiza.sankofa (no gender): **0 changed
  pixels.** Other no-gender and Legendary cards change in places a repeat of
  the SAME build also changes (a new-against-new repeat: 4,407 px on
  1cunningkitten's pills, 25,813 on Abella Danger's hearts), which is
  animation, not the build.
- The glyph's colour chain (black drop, white core, colour gas at
  `8 * DROP`) and its colours are the same code and the same values; the slot
  and its position are the same expressions. The male and female marks DO
  change shape (a font's symbol to Stash's path), which the coordinator ruled
  replaces the byte-comparable bake as the bar: their match to the DOM rose
  from 0.500 to 0.648 (mars) and 0.605 to 0.906 (venus).

## Before and after, home page performer row (`pages-front`)

`refract.ownFrontPage` on against off, "Recently added performers" row, 1440.

| gender | performer | DOM draws | canvas before | canvas after | IoU before -> after | mad before -> after |
|---|---|---|---|---|---|---|
| FEMALE | Ravyn Moore | venus | venus (text) | venus | 0.600 -> **0.743** | 10.62 -> 6.23 |
| TRANSGENDER_FEMALE* | Serena Hill | transgender | **venus** | transgender | 0.298 -> **0.766** | 23.61 -> 7.51 |
| NON_BINARY* | Luna Colombiana | non-binary | **U+26A5** | non-binary | 0.244 -> **0.803** | 20.89 -> 6.28 |
| MALE* | Steph Wilde | mars | mars (text) | mars | 0.612 -> **0.733** | 15.42 -> 7.33 |

`shots/home-glyphs-before-after.png`: top row old build, bottom new, DOM then
canvas per gender.

## Before and after, card back

A real click on each card's flip control (`.refract-card-flip-btn` on the DOM,
`.refract-grid-flip` on the canvas), pointer moved away, shot. The DOM back's
glyph is `.refract-cb-gender`, 16.52px, `filter: none`, fill per 03_cards.css.
The canvas back's whole title row sits about 8px higher and 4 to 5px left of
the DOM back's on BOTH builds (ledger row), so the glyph boxes are compared at
their best alignment within a small search.

| gender | performer | DOM back draws | canvas back before | canvas back after | IoU before -> after (at shift) |
|---|---|---|---|---|---|
| TRANSGENDER_FEMALE | Mishelle Rios | transgender | **venus** | transgender | 0.312 -> **0.797** (-4, -8) |
| TRANSGENDER_MALE* | Abbie Sykes | transgender | **mars** | transgender | 0.286 -> **0.774** (-5, -8) |
| INTERSEX* | Abigaiil Morris | transgender | **U+26A5** | transgender | 0.465 -> **0.791** (-5, -8) |
| NON_BINARY | Jessie Belle | non-binary | **U+26A5** | non-binary | 0.252 -> **0.701** (-4, -8) |
| FEMALE | Aaliyah Hadid | venus | venus (text) | venus | 0.718 -> 0.689 (-4, -7) |
| MALE* | Aaliyah Yasin | mars | mars (text) | mars | 0.495 -> **0.711** (-5, -8) |

The venus back reads 0.03 lower after: the text venus happened to fit the DOM's
ink slightly better at this size, and the canvas back's path carries about 15%
more ink than the DOM back's on every glyph (ledger row), so this is a size
question of the back, not a shape one. `shots/back-glyphs-before-after.png`:
old build then new, DOM back left, canvas back right.

## Open

In `docs/briefs/owned-pages/LEDGER.md` under Performer grid:

- the canvas back's title row offset (about -4.5, -8 px) and its glyph's
  ~15% extra ink against the DOM back;
- the canvas front glyph's 0.1 to 1.1px left shift by column, which looks like
  card placement;
- no real MALE, TRANSGENDER_MALE or INTERSEX performer in this library; those
  were proved by read-side substitution.

Not deployed, not merged.
