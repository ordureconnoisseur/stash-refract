# grid-fixes-4 build log

Findings R3 and R4 of `docs/briefs/review3-grid/REVIEW.md`, the favourite
write that review's section 5 left standing, and, relayed mid-round by the
overseer, findings 3.2 and 3.6 of `docs/briefs/review3-front/REVIEW.md`,
which land in `grid/src/plate.ts` and so reach `pages-front` as well, and the
canvas half of R2 once polish-3 had fixed the theme half.

R1 is a ruling (the canvas grids ship as previews with documented gaps; the
card back, the Ascension rank and score and the count popovers are not built
this round). This lane touched no file in `css/`.

Branch `grid-fixes-4`, worktree `C:\Users\ethork\Projects\stash-refract-gridfix4`,
based on `entity-pages` at 41171fc.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard, and the one write
  path this lane changed was exercised entirely inside it.
- The theme's deploy directory was never touched. A clean `npm ci` and
  `npm run build` of the unmodified `grid/` source reproduces the deployed
  `grid/dist/refract-grid.js` exactly, md5
  `bc1b2067932a64e4ef781ce630db8b80`, so every "before" number below is the
  shipped candidate.
- **A second dev plugin, `aaa-refract-gridfix4-dev-css`**, for the last item
  only. The deployed candidate is `8596f2a`, which is BEFORE polish-3, so the
  theme's reduced-motion block on the live page was still the broken one. The
  plugin serves polish-3's two rules verbatim from `entity-pages` at
  `51cda7f`, and its id sorts before `refract` so Stash loads it last and the
  rules win ties. Stash does not notice a new plugin directory on its own;
  `mutation { reloadPlugins }` does, and it writes nothing. Proof that it took:
  under the mode the DOM's own cards report `animation: none`, `border-color:
  rgba(255, 255, 255, 0.12)` on every tier and 0 of 8 rects moving over 1.8 s,
  where before the plugin the Legendary card still reported
  `refractCardBreatheLegendary, refractCardFloatLegendary`, a transparent
  border and a moving rect.
- **One dev plugin, `refract-gridfix4-dev`**, whose id sorts after `refract`
  so Stash loads it first and its registration is the one kept. It carries
  `refract-grid.js` and, from the point the front-page findings arrived,
  `refract-front.js`. This lane changed no stylesheet of its own, so the
  theme's deployed `refract-grid.css` is already this lane's; the CSS dev
  plugin above carries somebody else's rules, not this lane's.
- **The hand-over is proved, not assumed**, on the grid. Every grid run
  carried `pre-first-wins.js`, which wraps `PluginApi.patch.instead`, keeps
  the FIRST registration of a patch point and drops every later one, and
  reports the count. Every grid run reports
  `{"PerformerCardGrid":2,"kept":1,"dropped":1}`.
- **The front page is the exception, and it is written down rather than
  worked around.** With `pre-first-wins.js` in place the surviving `FrontPage`
  registration reports `falling back to the theme front page: setting off`
  even though `localStorage.getItem("refract.ownFrontPage")` reads `1` in the
  same document and the `Storage.prototype` override is still installed, so
  the canvas never mounts. Without it all three registrations stand and the
  rows draw. So the home-page runs carry no first-wins prescript and the
  measurement itself is the discriminator: the gender glyph's ink box is
  9 x 13 on the theme's plate and 13 x 18 on this lane's, so which build drew
  is legible in the numbers. The control run, with this lane's
  `refract-front.js` removed from the dev plugin, reads 9 x 13; the run with
  it reads 13 x 18. Whoever owns `pages-front` next should look at why one of
  its three copies reads that key as off.
- Probe port 9251, `PROBE_LANE=grid-fixes-4`, a private copy of `probe.js`
  and `stamped.sh` with the port changed and nothing else. Every run carried,
  in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js` and
  exactly ONE locked seed (`pre-grid-on.js` / `pre-grid-off.js`, or
  `pre-ownFrontPage-on.js` / `-off.js` for the home page).
- Clicks and hovers are real CDP input events. Pixel comparisons that involve
  a tiered card are taken under `prefers-reduced-motion: reduce`, because a
  Legendary or Bronze card floats and two frames of a floating card are not
  the same picture.
- The user's live card configuration, read off the body on every run:
  `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`, `refract-minimal-cards`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-cb-tray-off`. Dark, not lite.
- **No writes escaped.** After the last run `{ configuration { ui } }` holds
  no `own*Page`, no `webgl*` and no `gridfix*` key, and the user's own values
  are intact: `refract.pcPills` still `rating,age,o,scenes`,
  `refract.pcCountryMode` still `name`, `refract.accent` still `purple`,
  `refract.liteMode` and `refract.lightMode` still `0`, `refract.flourish`
  still `extravagant`, `refract.perfCardStyle` still `refract`. **Two hearts
  were clicked, both on performer 1691 (1cunningkitten)**, one on each build;
  1691 and 1310 (18yearoldsluttt), the two ids earlier rounds clicked, both
  still read `favorite: false`.

---

## 1. R3: the 44px touch floor on the hit layer. `b7f97da`

`grid/src/grid.ts`.

### The finding, reproduced

`/performers?sortby=name&perPage=40` at 390 x 844, dark, the deployed build.

| target | canvas | DOM |
|---|---|---|
| card | 171.09 x 255.64 | 171.11 x 255.66 |
| favourite | 50.38 x 50.38 | 50.39 x 50.39 |
| selection check | **31.50 x 31.50** | 17.50 x 17.50 |
| Scenes pill | **41.27 x 23.42** | 41.44 x 24.84 |
| country caption | **43.94 x 13.09** | same caption |

### The fix

6.11 is width-driven and not touch-gated, and `12_mobile.css` turns the card
row into a two-column grid at 768 and below. That is the same question, so it
is read from the same place: `layout.mode` is `grid` exactly when the theme's
own mobile rule is in force, and nothing in `grid.ts` writes a second copy of
the breakpoint. Below it the check grows to 44 about its own centre, and
every LINKED plate rect becomes a band at least 44 tall about its own centre,
clamped to the card so no band reaches the row below. Any two bands that
would overlap split the gap between their two DRAWN boxes, and no band is
ever clipped inside its own glyph.

Widths are deliberately left alone. The Scenes pill's neighbours in the strip
are drawn pills that are NOT links, so a band wide enough to clear 44 would
quietly turn a tap on the O count into a scenes filter. The country caption
is 43.94 wide, which is 44 to within a rounding error and is the number the
ruling itself quotes.

**What the band costs, stated plainly.** A 44px band around a 13px caption
has to come from somewhere. Centred, it reaches about 15px above the caption,
into the foot of the picture, and about 15px below it, over the left end of
the stat strip. Both of those currently open the performer page, the card hit
still covers about 85 per cent of the card, and centring is the only
arrangement that keeps the drawn thing in the middle of its own target. The
alternatives both spend the whole 31px on one side.

### Measured after

At 390, `/performers?sortby=name&perPage=40`:

| target | before | after | DOM |
|---|---|---|---|
| selection check | 31.50 x 31.50 | **44 x 44** | 17.50 x 17.50 |
| Scenes pill (card 1) | 41.27 x 23.42 | **41.27 x 44** | 41.44 x 24.84 |
| country caption | 43.94 x 13.09 | **43.94 x 44** | same |
| favourite | 50.38 x 50.38 | 50.38 x 50.38 | 50.39 x 50.39 |

Every band answers `elementFromPoint` with itself at its centre and at both
its vertical edges. Overlapping pairs over every favourite, check and sub
anchor in the layer, at rest, at the bottom of the page and back at the top:

| route | width | targets | overlapping pairs | under 44 high | unreachable |
|---|---|---|---|---|---|
| `/performers?perPage=250` | 390 | 36 | **0** | **0** | 0 |
| `/performers?perPage=250` | 600 | 28 | **0** | **0** | 0 |
| `/tags/52/performers` | 390 | 47 | **0** | **0** | 0 |
| `/tags/52/performers` | 600 | 31 | **0** | **0** | 2, and 2 before |
| `/performers?perPage=250` | 1440 | 72 | **0** | 52, unchanged | 1, and 1 before |
| `/studios/315/performers` | 1440 | 60 | **0** | 45, unchanged | 0 |

The "under 44" column at 1440 and the two unreachable targets at 600 read the
same on the build before this one, checked by swapping the dev plugin's copy;
the 600 pair are targets the sticky toolbar covers, not a defect this change
introduced.

**1440 is unchanged, and so is every drawn pixel.** At 1440 the rects are the
review's own numbers to the hundredth: check `(25.00, 152.94) 31.5`, Scenes
`(219.91, 505.33) 61.59 x 36.20`, country `(592.08, 484.75) 83 x 13.09`. And
a full-page screenshot at 390 under reduced motion, taken with the dev plugin
holding the old bundle and then the new one, is **pixel-identical**: max
absolute channel difference **0** over 844 x 390, zero differing pixels.
`shots/r3-390-after.png`.

The split branch is defensive. No country name in this library is wide enough
at any width to reach the Scenes band, so the pairwise resolution never fires
here; what is measured is the invariant it exists to hold, which is the 0 in
the overlapping-pairs column on 274 targets across four routes and three
widths.

---

## 2. The favourite goes through Stash's own mutation. `04a93f1`

`grid/src/pluginApi.ts`, `grid/src/grid.ts`, `grid/src/component.ts`.

`pluginApi.ts`'s `gql()` is a bare `fetch('/graphql')` under this bundle's own
operation name, `RefractGridSetFavorite`, so the write reached the server and
never reached Apollo: Stash's cached copy of the performer kept the old value
until the page was reloaded. `PerformerCard.Overlays` in v0.31.1 calls
`usePerformerUpdate()` and sends `{ variables: { input: { id, favorite } } }`,
and `PluginApi.utils.StashService` publishes that hook, so the grid calls it.

It is called from the React half, unconditionally and once per render so the
fiber's hook count never varies (rule 2), and handed to the controller
through a ref beside the callbacks it already had, so a changed mutation
identity does not tear the grid down mid-scroll. The bare fetch stays as a
named floor for a host that does not publish `StashService`, which is not in
the plugin API's documented contract, and its operation name is now Stash's
own.

**Proved with the guard.** A real pointer click at (248.6, 178.83), card 1's
heart, 1440 dark, `/performers?sortby=name&perPage=40`, on the canvas and
then on the DOM:

```
canvas  {"operationName":"PerformerUpdate","variables":{"input":{"id":"1691","favorite":true}},"query":"mutation PerformerUpdate($input: PerformerUpdateInput!) ...
DOM     {"operationName":"PerformerUpdate","variables":{"input":{"id":"1691","favorite":true}},"query":"mutation PerformerUpdate($input: PerformerUpdateInput!) ...
```

1098 bytes each and **byte-identical**, md5
`4851ae4857cf7d90ff9905cede509b4d`, down to the `PerformerData` and
`SlimTagData` fragments Apollo attaches. The guard reported `swallowed: 2` on
both runs, one of which is stash-tv's `ConfigurePlugin`.

**The ids clicked are 1691 (1cunningkitten), twice.** Both it and 1310
(18yearoldsluttt) still read `favorite: false` on the server.

**The revert and the toast.** With a prescript that refuses `performerUpdate`,
the heart goes back to `aria-pressed="false"` and to "Add 1cunningkitten to
favourites", and Stash's own toast container shows

```
Could not add 1cunningkitten to favourites.
```

Stash's own performer card in the same case shows nothing and leaves an
unhandled `ApolloError` on the page. That half is Stash's and this half is
ours, which is what the entity grids' N9 found for studios.

---

## 3. R4 and the two front-page findings. `9a15791`

All three are in `grid/src/plate.ts`, which `pages-front` bakes through, so
`pages-front/dist` is rebuilt with `grid/dist`. `tsc --noEmit` is clean in
`grid`, `pages-front`, `grid-scenes` and `grid-entities` after every change.
(The R3 commit changed only `grid/src/grid.ts`, which nothing else imports:
`pages-front/dist` rebuilt byte-identical there and was not committed.)

### 3.1 The gender glyph fills the slot the DOM gives it (front 3.2)

`.gender-icon` is an SVG box of exactly `1.35rem`, and an SVG fills the box it
is given. A TEXT glyph at that font size does not, because a font size is an
em box and the Venus symbol's ink is about two thirds of it; the bake asked
for `GENDER_SLOT * 0.9` and got a mark 0.65 of the theme's on each axis. The
size is now solved for from the glyph's own ink box at a probe size, and the
glyph is centred in the slot by its INK rather than by its advance, which is
what put it about 3px left of the DOM's.

Ink counted as `R > 140` and `R - G > 40` inside the DOM's own 18.89px box at
card-relative (11.5, 8.17), 1440 dark, reduced motion.

| surface, card | before | after | DOM |
|---|---|---|---|
| grid, Aaliyah Hadid | 66, box 9 x 13 | **133, box 13 x 19** | 121, box 13 x 19 |
| grid, Aaliyah Yasin | 65, box 9 x 13 | **129, box 13 x 19** | 122, box 13 x 19 |
| home, Calista Melissa | 67, box 9 x 13 | **134, box 13 x 18** | 125, box 13 x 19 |
| home, Leona Mia | 67, box 9 x 13 | **132, box 13 x 18** | 125, box 13 x 19 |
| home, Carly Kiss | 67, box 9 x 13 | **134, box 13 x 18** | 125, box 13 x 19 |
| home, Reina Flore | 65, box 9 x 13 | **132, box 13 x 18** | 125, box 13 x 19 |

The ink box is the DOM's on the grid and one pixel short of it on the home
row. The pixel COUNT runs 6 to 10 per cent over the DOM's, which is the glow
chain filling a box that is now the right size rather than a smaller one; the
colour is unchanged and still right, mean R and G within 2.5 on every card.

### 3.2 The pill is a two-column CSS grid (front 3.6)

`.stash-perf-stats > *` is `display: grid` with two auto columns and
`justify-items: center`, and the label spans both on the row above. So when
the label is the widest thing in the pill, which it usually is, the slack goes
into the two COLUMNS equally and the mark and the number are each centred in
their own. Read off the live DOM card at 1440, the O count pill: content box
37.27 wide starting 10.33 from the pill's left edge, tracks `21.02px 12.69px`
with a 3.57px gap, mark 13.08 centred in the first and the value 4.75 centred
in the second, which is exactly 13.08 + 3.57 + 4.75 = 21.40 with the label's
remaining 15.87 split in half.

The bake drew the pair as one centred run, which put the mark about 3px right
of the DOM's and the number about 3px left. That is the whole of finding 3.6:
the mark was not lighter, it was outside the box the measurement used. Three
of its columns were past the box's right edge, which is also why the ink box
read 9 x 13 against 13 x 13.

Ink over luminance 170 inside the DOM's own 13.08px O-count mark box:

| card | before | after | DOM |
|---|---|---|---|
| grid, 1cunningkitten | 43.2%, box 9 x 13 | **64.5%**, 13 x 13 | 61.5%, 13 x 13 |
| grid, 18yearoldsluttt | 53.3%, 10 x 13 | **70.4%**, 13 x 13 | 66.9%, 13 x 13 |
| grid, Aaliyah Hadid | 53.8%, 10 x 13 | **70.4%**, 13 x 13 | 66.9%, 12 x 13 |
| grid, Aaliyah Yasin | 58.6%, 10 x 13 | **79.3%**, 13 x 13 | 74.6%, 12 x 13 |
| home, Calista Melissa | 58.6%, 10 wide | **79.9%**, 13 | 72.2%, 13 |
| home, Leona Mia | 79.9%, 13 wide | **92.3%**, 13 | 89.3%, 13 |
| home, Carly Kiss | 62.7%, 12 wide | **76.4%**, 15 | 80.4%, 15 |
| home, Reina Flore | 54.4%, 10 wide | **74.6%**, 13 | 69.2%, 13 |

A fifth light becomes 3 to 8 points heavy, and every mark box is the DOM's.
The position is now the DOM's too: dumped column by column, the O cluster
occupies the same columns on both builds and the value glyph is within a
pixel, where before the cluster sat three columns right.

Icons are also clipped to their own viewBox, because an inline `svg` is
`overflow: hidden` and the O count's path runs to y = -1.26, above its
36-unit box.

### 3.3 The pill's inset light (R4)

`0 0 10px rgba(255,255,255,.18) inset` is not a ring: it is the whole outside
of the pill, blurred, painted inside it, so it lights the interior from every
edge and fades over ten pixels. The bake approximated it with a 4px stroke
carrying a 0.5-alpha shadow, and a blurred thin line carries a small fraction
of the ink a blurred solid does at the same radius, which is the error this
file already records twice for other elements. It is now cast the standard
way: clip to the pill, fill the OUTSIDE of it with a zero-offset shadow.

Both it and the 1px `0 0 0 1px white/.35 inset` ring are drawn against the
PADDING box rather than the border box, because that is where an inset shadow
is painted and the border paints over it. Casting from the border box put
about four luminance levels too much in, measured.

**R4's own window**, `/performers?q=1cunningkitten` at 1440 dark, one card
with page background on every side. Median luminance inside each of the DOM's
own four pill rects, inset 3px.

| | Rating | Age | O count | Scenes | median of four |
|---|---|---|---|---|---|
| canvas before | 67.71 | 84.93 | 72.28 | 66.93 | **70.00** |
| canvas after | 75.64 | 97.14 | 86.43 | 72.43 | **81.03** |
| DOM | 73.57 | 90.49 | 83.21 | 69.64 | **78.39** |

The review measured 69.98 against 77.78 in this window, so the reproduction
is exact. The gap goes from **-8.39 to +2.64**.

The windowed reading is what found it and is the better evidence. Median in
the 3-to-7px band against the core, per pill:

| | pill 1 | pill 2 | pill 3 | pill 4 |
|---|---|---|---|---|
| canvas before | 67.21 / 68.64 | 75.14 / 93.57 | 70.35 / 78.99 | 64.96 / 68.21 |
| canvas after | **78.25 / 72.93** | **97.17 / 97.06** | **87.64 / 85.64** | **76.00 / 70.43** |
| DOM | 76.60 / 70.07 | 93.92 / 87.99 | 88.35 / 80.28 | 73.67 / 66.35 |

The DOM reads brighter at the rim than at the core on all four pills. The
bake read DARKER at the rim on three of four; it now reads brighter on all
four, which is one missing light, not a fill that was too dark.

**The strip mean, and what this costs.** In the same window the strip band
mean goes from 89.87 to 92.17 against the DOM's 88.78, so the strip's own
agreement loosens from +1.09 to +3.39. On the home row, where the pictures
behind the strip are bright and the pill interiors were already 2 to 6.5
levels ABOVE the theme's, the same light lifts them by 3 to 4 more: pill
median of four 137.88 / 173.76 / 153.32 / 123.91 becomes 141.13 / 176.05 /
156.05 / 128.19 against the DOM's 135.77 / 167.29 / 150.65 / 124.17, with the
strip mean moving about one level. Across the nine cards measured on the two
surfaces the mean absolute error against the DOM falls from 6.3 to 5.6, the
finding's own window closes, and the rim-to-core structure becomes the DOM's
everywhere. The remaining overshoot on a bright picture is the
`backdrop-filter: blur(6px)` this bake still cannot reproduce, recorded as a
gap by the lane that wrote the fill and still one.

### What did not regress

`/performers?perPage=250` at 1440, `/performers?perPage=40` at 390,
`/studios/315/performers` at 1440 and `/tags/52/performers` at 600, each at
rest, at the bottom of the page and back at the top:

| | hits | overlapping pairs | uncaught errors |
|---|---|---|---|
| 1440, 250 per page | 20 / 20 / 20 | 0 | **0** |
| 390, 40 per page | 10 / 10 / 10 | 0 | **0** |
| 1440, studio performers | 15 / 15 / 15 | 0 | **0** |
| 600, tag performers | 8 / 8 / 8 | 0 | **0** |

Screenshots: `shots/plate-dom-1440.png`,
`shots/plate-canvas-before-1440.png`, `shots/plate-canvas-after-1440.png`,
all four cards of `/performers?sortby=name&perPage=40` at 1440 dark under
reduced motion.

One console error appears on the home page under the failure prescript and
belongs to another plugin: `Cannot read properties of undefined (reading
'findScene') @plugin/stashUserscriptLibrary...`.

---

## 4. R2's canvas half: under reduced motion a tier card is an unrated card's edge. `8f90b30`

`grid/src/renderer.ts`.

R2 was a theme defect and polish-3 fixed it (`07d9b17`, merged at `51cda7f`):
the tier animations really stop now, and because the halo and the white
keyline both live inside the breathe keyframes, `03_cards.css` hands the card
back the rim every other card has, `--glass-border` in dark and the accent
tint in light. The canvas was matching the BROKEN block: it froze the tier
halo at alpha 0.86 and kept the tier keyline. So the two surfaces went on
disagreeing, in the other direction.

The canvas now bakes no tier halo under the mode, draws the resting rim in
place of the tier's inner bleed, and gives a tiered card the plain hover halo,
which on the DOM is the only thing left to answer a pointer with once the
tier's own halo is gone. The sash stays: it is a `.rating-banner`, not an
animation, and the theme's block only takes its animation away. The float was
already skipped. Light mode needs no code, because light falls back to the DOM
grid; the light value is written into the comment so the next reader does not
have to find it again.

**Measured**, `/studios/315/performers` at 1440 dark under
`PROBE_MEDIA="prefers-reduced-motion:reduce"`, with polish-3's rules live.
The 8px gutter immediately beside a card's right edge, over that card's own
height; mean and 90th percentile.

| card | DOM (fixed theme) | canvas before | canvas after |
|---|---|---|---|
| Legendary (Abella Danger) | 10.25 / 11.00 | 164.69 / 202.04 | **12.60 / 15.28** |
| Bronze (Dillion Harper) | 10.26 / 11.00 | 167.42 / 212.14 | **12.20 / 13.00** |

**Nothing moves.** Two independently settled frames of the same page are
pixel-identical across the whole 1440 x 1000 viewport: max channel difference
**0**, zero differing pixels.

**The rim.** The 6px band straddling the card's left edge, mean per column,
outside to inside. On the canvas the tiered card now reads what the untiered
card beside it reads, as it does on the DOM:

| | -3 | -2 | -1 | 0 | +1 | +2 |
|---|---|---|---|---|---|---|
| DOM, Legendary | 11.3 | 11.1 | 11.0 | 56.3 | 152.6 | 116.1 |
| DOM, untiered | 8.0 | 8.1 | 9.0 | 50.0 | 124.4 | 124.7 |
| canvas before, Legendary | 128.6 | 174.7 | 213.8 | 179.5 | 179.6 | 130.8 |
| canvas after, Legendary | **12.3** | **12.1** | **12.4** | 133.2 | 117.3 | 118.3 |
| canvas after, untiered | 10.0 | 10.1 | 10.0 | 145.5 | 130.0 | 129.7 |

The one-column offset between the canvas's rim and the DOM's is pre-existing
and shows on the untiered pair too; it is where the 1px stroke lands, not
whether it is there.

**Default motion is untouched.** The branch is the same code it was, and the
gutter at default motion differs between two frames of the SAME build by 3 and
7 levels, which is the breathe phase a single screenshot catches: 194.71 and
135.48 before, 197.76 and 128.15 after, against the DOM's 159.46 and 177.09 in
its own phase. A single frame of a breathing card is not a measurement, which
is why the reduced-motion emulation is where this was measured.

The favourite heart stays drawn at rest under the mode. That is the house
answer and it is not changed here.

Screenshots: `shots/reduced-motion-dom-fixed.png`,
`shots/reduced-motion-canvas-before.png`,
`shots/reduced-motion-canvas-after.png`.

## What is still open

1. **The rating mark on a tiered card reads heavier than the theme's**, and a
   little more so now that it is correctly centred in its column: 79.3 and
   75.1 per cent of the DOM's own box against the DOM's 66.5 and 58.6, where
   before it was 77.5 and 70.4. The mark is in the right place and the right
   shape; it carries more glow. Not part of either finding, measured here
   because the same window answered both.
2. **The untiered card on the LIST page still reads darker across its whole
   strip than the DOM's**, 98.7 against 111.84 band mean on card 1 of
   `/performers?perPage=40`, and its pill medians follow. The single-card page
   does not show this, so it is the thumbnail resampling residual (round 1's
   F3) and not the pill.
3. **The `backdrop-filter: blur(6px)` behind every pill**, still not
   reproducible from a texture drawn over the cover.
4. **One of the three `pages-front` copies reads `refract.ownFrontPage` as
   off** when a first-wins prescript keeps only the first registration. See
   the environment note.
