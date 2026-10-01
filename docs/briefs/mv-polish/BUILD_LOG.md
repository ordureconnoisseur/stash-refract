# mv-polish lane

The author's complaint about the multiview surfaces (phone-multiview f9f40c8
and the desktop tray from multiview-wall / multiview-fixes): "needs quite a
bit of polish with the icons and centring and the count pills. Looks
clunky. Needs care and attention". This lane is that polish, measured from
pixels, nothing re-laid out beyond the surfaces named, the author's rulings
kept (five fixed dock slots, Multiview as the card at the top of More, the
bubble glyph and numbers only with the sentence for screen readers, More
keeps its count badge, the desktop item right of New at its fixed place).

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-mvpolish` |
| Branch | `mv-polish` from `entity-pages` at dddb3c0 |
| Probe port | 9251, `PROBE_LANE=mvpolish` |
| Rig | `scratchpad\mvpolish\`: the phone-multiview rig (probe.js with `tap`/`tapSel`/`PROBE_TOUCH`, the queue fake `mvfake.js`, `helper.js`, seeds empty/three/mixed/full/mixedpick, `m-dock.js`, `m-nav.js`) plus `meas.js` (rects, type, and each svg's rendered stroke in px), `ink.py` (a count's numerals: ink box centre against the fill box centre, from the screenshot), `bub.py` (the bubble's gaps read ink to ink), `contrast2.py` / `xc.py` (pixel contrast) |
| Prescript | the shared `pre-all.js` read only, then the fake, the helpers, one seed, through `PROBE_EXTRA_PRESCRIPT` |
| Before build | `git archive dddb3c0` served by `mvproxy.js` on :9292 |
| After build | this worktree served by `mvproxy.js` on :9291 |
| Writes | none reached Stash. Every multiView `configurePlugin` landed on the in-page fake and was swallowed (5 writes, 6 swallowed per bubble run). Server afterwards: `plugins.multiView.queue = ["202670","201947"]` as before; `configuration.ui` byte-identical by md5 (ui.refract 8a98389512eecffa89fadd3e4c2de3b8 before and after). No deploy, no push. |
| Tokens | none added. |

---

## 1. One count component

`.refract-mvw-count` (13_plugins) is the navbar item's count, More's badge
on the dock and the bubble's total. Before, they were three rules at 18px,
16px and 20px. Now: one 17px pill, min-width equal to its height, a pill for
two digits, `--fs-xs` 700, tabular numerals, black ink (the light-mode table
that switches five presets to white now keys on the one class).

17 because the numerals' ink is 7px tall at 1x (5 wide for most digits): an
odd box is the only one an odd ink can sit dead centre in; at 2x both are
even. The vertical offset was read off the pixels: box-centred, the numerals
sat 1.0px high in the 17px pill (ink 4 above, 6 below), so the pill takes
`padding: 2px 5px 0`, which lowers the centred line box by exactly 1px.

Numerals, ink box centre minus fill box centre, css px (+ is right / down),
`ink.py` on the screenshots:

| count | build | dark 1x | dark 2x | light 1x | light 2x |
|---|---|---|---|---|---|
| navbar | before (18px) | +0.50, -0.50 | +0.50, -0.50 | +0.50, -0.50 | +0.25, -0.50 |
| navbar | after (17px) | +0.50, 0.00 | +0.50, 0.00 | +0.50, 0.00 | +0.25, 0.00 |
| More badge | before (16px) | -0.50, -0.50 | -0.50, -0.50 | -0.50, -0.50 | -0.25, -0.50 |
| More badge | after (17px) | 0.00, 0.00 | 0.00, 0.00 | 0.00, 0.00 | +0.25, 0.00 |
| bubble total | before (20px) | +0.50, -0.50 | +0.25, -0.50 | +0.50, -0.50 | +0.25, -0.50 |
| bubble total | after (17px) | +0.50, 0.00 | +0.25, 0.00 | +0.50, 0.00 | +0.25, 0.00 |

Vertical is 0.00 everywhere after (was 0.5 high everywhere before). The
remaining horizontal half pixel is the digit, not the pill: a "5" or "6"
paints 6px of ink inside a 17px box, so one side is a pixel wider at 1x
(it is 1 device pixel at 2x). A "3" (5px ink) measures 0.00.

## 2. One icon family

Every multiview glyph is now drawn by one hand: the dock's
(`MOBILE_NAV_ICONS`), a 24 grid at stroke 2, round caps and joins, sized by
CSS (refract.js `MVW_ICONS`, `MVW_GLYPH24`). The old 14-grid wall glyph is
gone.

The wall glyph's squares sit at 2.57 and 14.57, 6.86 wide: at the navbar's
14px that is 1.5 and 8.5, 4 wide, every edge on a half pixel. The
round-number drawing (3.5 / 13.5, 7 wide) went to grey at 14px 1x (four
variants were rendered side by side in the page before choosing; frames in
the rig, `glyphs-dark-y.png`).

| glyph | where | before | after | neighbour it matches |
|---|---|---|---|---|
| wall | navbar item | 14px, 14 grid, 1.50px line | 14px, 24 grid, 1.17px | Stats 14px 1.17, Settings 14px 1.17 |
| wall | More card tile | 20px, 1.67px | 20px, 1.67px (snapped drawing) | More rows' icons 20px 1.67 |
| wall | bubble | 18px, 1.50px | 18px, 1.50px (snapped drawing) | dock icons are 26px 2.17 (same drawing, scaled) |
| play | tray and More card Open | 12px, 12 grid, filled sliver | 14px, 1.17px, filled and stroked (rounded corners), box 0.75 right of centre | Edit dock pencil 14px 1.17 |
| plus / minus | tray door | 12px, 12 grid, 1.80px | 14px, 1.17px | the same |
| close | tray remove | 10px, 10 grid, 1.60px, `--text-muted` | 18px, 1.50px, 0.72 ink | More rows' chevron 18px 1.50 |
| chevron | More card | "See all" + a 16px sheet glyph (mask) | 18px, 1.50px, `--text-muted` | More rows' chevron 18px 1.50, same column |
| filter | tray tile, More strip | the word "Filter" at 10.08px in a dashed box | funnel 16px, 1.33px | |
| bin | Clear the wall | none | 14px, 1.17px | |

## 3. More sheet card (items 1 to 5)

1. "See all" and its sheet glyph (it read as a battery) are replaced by the
   rows' own chevron, on the rows' chevron column, in their muted ink. The
   button's accessible name still ends "See all".
2. Outlines spent by role: the card lost its border (a quiet `--fill-3`
   well in dark, `--fill-2` in light, where `--fill-3` read as a grey slab);
   the filter chip lost its dashes (accent tint plus the funnel); Open the
   wall lost its rim. The sheet keeps its rim, the icon tile keeps the rows'
   rim, the thumbnails are the content.
3. Columns, px from the viewport edge:

   | | icon tile | title / label | chevron | strip | Open the wall |
   |---|---|---|---|---|---|
   | More rows (390) | 25 | 73 | 345 to 363 | | |
   | card before (390) | 25 | 73 | "See all" 301 to 360 | 73 | 26 to 364 (full card) |
   | card after (390) | 25 | 73 | 345 to 363 | 73 | 73 to 203 |
   | More rows (600) | 25 | 73 | 555 to 573 | | |
   | card after (600) | 25 | 73 | 555 to 573 | 73 | 73 to 203 |

   The empty row's switch ends at 363, the chevron column's right edge
   (the row's right padding went 12 to 8, the rows' own).
4. One strip family: thumbnails, filter tiles and "+N" are all 32 high,
   6px radius (half the control radius, the same as the tray's thumbs), one
   fill ramp, no outlines. "+N" went from `--fs-sm` muted to `--fs-base` 600
   in the text ink (5.33 to 11.11:1 dark). The tiny "Filter" word is gone.
5. Open the wall: the family's play glyph, a compact pill sized to its words
   on the title column, painted 36px (was a 44px full-width capsule with a
   rim), reaching the 44px touch floor through a transparent overlay. Card
   height 144 to 138; every inset inside it is 8.

The sheet at 390 x 844 with something on the wall now scrolls 56px (was 62).

## 4. Navbar item at 1440 (items 6 and 7)

6. Ink to the outer edge, left (glyph) and right (count fill): before 13.75
   and 11.0, after 9.9 and 10.0 (padding 12/10 became 8/9). The item's right
   edge does not move (1328.3 on `/scenes`, the row is anchored right); it
   is 6px narrower, 124.7 to 118.7, so its left edge is 1209.6 (was
   1203.6). The count numerals: see section 1.
7. The glyph is 14px at a 1.17px line, the Stats and Settings icons' size
   and weight (it was 1.50px, a third heavier).

## 5. Desktop tray (item 8)

- Play glyph as in section 2. Open the wall is 36px (was 38) on the 16px
  content column.
- One left column: title, Open the wall, thumbnails, the filter door, the
  switch text and Clear's words all start 16px inside the tray (Open and
  the door were at 12).
- One right edge: the remove glyph's ink ends 16.1px inside the tray, the
  header count's 16.0 (it was 18.2). Row right padding 8 to 7.
- Remove: 18px glyph in 0.72 ink. Its live state, measured from pixels
  (the rig's rows are all the unavailable state, so the attribute was
  cleared on one button in the page for the capture): 9.81:1 dark, 9.10:1
  light (before 5.85 and 6.82). The unavailable state stays aria-disabled at
  0.45, which is what the tray frames show.
- Clear the wall is a control: the bin glyph, `--fs-base` 600, the quiet
  danger recipe (6.5: the tray is the wall's edit surface), danger ink at
  rest and the danger tint on hover, its words on the 16px column. Contrast
  6.41 dark, 8.27 light (it was muted caption text at 5.52 / 5.36).
- Filter rows: the tile is the thumbnail's 52 x 30 box, accent tint and the
  funnel, no dashed border.
- Row text against the thumbnail: the title and subtitle block's box centre
  is 0.01px from the thumbnail's (203.65 against 203.64 in the first row);
  by the font's metrics its cap-top-to-baseline band sits 0.4px above that,
  under a pixel, so nothing was moved.

## 6. Dock badge (item 9)

- The badge is the count component, pinned over the More glyph's top-right
  corner and scaled with the dock icon.
- Separation: it is cut out of the three lines by a mask (a 2px gap, a
  radial gradient centred on the badge, `:has(.refract-dock-badge)` on the
  one burger button). A painted ring in the dock's surface colour was tried
  first and read as a dark outline over bright artwork, because the dock is
  0.72 glass; a mask has no colour to get wrong.
- While More's sheet or the tray is open the badge goes (fades and scales
  out; under reduced motion it only fades). Why: the button is an X then, and
  a number on a close control reads as a count of things to close; the card
  at the top of the sheet says the same number in words; and it sat on the X
  and across the active pill's rim. It returns when the sheet closes. Its
  accessible name is unchanged ("All pages, 3 items on the wall").

## 7. Bubble (item 10)

Glyph, change and total as one object: the glyph's ink and the count's fill
both sit 9px from the capsule's outer edge, and the change sits between them
with equal clear space, read ink to ink from the pixels (`bub.py`):

| | left rim to glyph | glyph to change | change to count | count to right rim |
|---|---|---|---|---|
| before, all runs (390 / 600, dark / light) | 14.0 to 14.4 | 9 | 7 (8 on one) | 9 |
| after, add and remove | 8.7 to 8.9 | 8 | 8 | 9 |
| after, burst "+3" | 8.5 | 8 or 9 | 9 | 8 |

The change ("+1", "-1", "+3") measured 1.0px high (its numerals' ink
centre against the capsule's); it is now 0.00 in every run. The count's
numerals are section 1's table.

## 8. Contrast, from pixels (lowest across 390 and 600)

| text or glyph | before dark | after dark | before light | after light |
|---|---|---|---|---|
| More: See all / chevron | 6.50 | 5.85 | 9.70 | 6.48 |
| More: Open the wall | 5.69 | 5.09 | 8.44 | 8.13 |
| More: filter tile | 6.50 | 5.18 | 9.61 | 8.04 |
| More: +N | 5.33 | 11.11 | 6.04 | 10.95 |
| tray: Open the wall | 6.13 | 6.13 | 10.06 | 9.97 |
| tray: filter tile | 6.69 | 6.12 | 11.08 | 9.86 |
| tray: remove, live | 5.85 | 9.81 | 6.82 | 9.10 |
| tray: Clear the wall | 5.52 | 6.41 | 5.36 | 8.27 |

All pass their floors (4.5 reading, 3 non-text). The chevron is a 3:1
glyph; the rows' own chevron is the same paint.

## 9. Frames

`shots/`, before (dddb3c0) against after (mv-polish):

- `more-390-dark.png`, `more-390-light.png`, `more-600-dark.png`,
  `more-600-light.png`: the More sheet with the empty, three and sixteen
  seeds.
- `dock-badge-390.png`, `dock-badge-600.png`: the dock with More's badge,
  sheet closed and open, dark and light, at 2x zoom.
- `bubble-390.png`, `bubble-600.png`: add, remove, a burst of three; dark
  and light; 3x zoom.
- `nav-1440-dark.png`, `nav-1440-light.png`: the navbar item (3x zoom).
- `tray-1440-dark.png`, `tray-1440-light.png`: the open tray.
- `crops-2x-badges-dark.png`, `crops-2x-badges-light.png`: every count at
  device pixel ratio 2.
- `crops-2x-icons-dark.png`, `crops-2x-icons-light.png`: the More card and
  the tray's glyphs at device pixel ratio 2.

The 2x desktop runs hung in the harness's closing full-page capture (2880 x
1800 with the backdrop blurs); their clips are taken before that, and the
re-runs skip the full-page capture. Measurement rects for 2x are the 1x
rects (the layout is the same at any pixel ratio).

## 10. Checks

`node --check refract.js` and `bash tools/lint/run.sh` exit 0; braces and
comment markers balance in 13_plugins (445/445, 272/272); no em dashes in
the diff; `git log dddb3c0..mv-polish` carries no attribution trailers. No
React node is moved: everything changed is markup Refract builds itself (the
tray, the More card, the bubble, the item, the badge).

## 11. Decided, not done

- The sheet still scrolls 56px at 390 x 844 with something on the wall.
  Making it fit means Open the wall shares the strip's row, and at 390 four
  thumbnails and "+12" already fill the title column (288 of 290px). The
  card is the sheet's first thing, so what falls below the fold is Stats and
  Settings, which shorter phones already scrolled to.
- The navbar item's left edge moved 6px left because the item is 6px
  narrower; its right edge and its place between New and Stats are as
  before, and it still does not move between routes.
- The empty-wall tray copy ("press +") is shared with desktop and was left.
