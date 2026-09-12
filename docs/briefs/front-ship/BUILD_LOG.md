# front-ship build log

The round-5 home-page review's release gate. Three findings: the phone
performer card (N1), the empty row of an undrawn kind (N3), and Ascension's
badge against the shared plate (N4).

Branch `front-ship`, worktree `C:\Users\ethork\Projects\stash-refract-frontship`,
based on `entity-pages` at e8723bf. Review:
`docs/briefs/review5-front/REVIEW.md`. Bundle: `pages-front/` only. Nothing
under `grid/`, `pages/`, `css/` or `refract.js` was touched.

| finding | commit | what it was |
|---|---|---|
| N1, the phone performer card | `8164b1c` | the canvas drew 280 where Stash narrows the carousel's performer card to 16rem at 576px and under |
| N3, the empty row of an undrawn kind | `8baf335` | the kind branch answered before the empty branch, so a row Stash never drew was called Stash's carousel |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database, read only. Dark, not lite, reduced motion emulated on every run in
  this log (`PROBE_MEDIA=prefers-reduced-motion:reduce`): the theme floats and
  scales its high-tier cards every frame, so a card read at default motion is
  230.27 wide rather than 224 and every number taken with it is wrong. Every
  run carried the write guard (`pre-guard.js`).
- The user's live card configuration off the body, unchanged all round:
  `perfCardStyle = refract`, so `refract-perf-layout-card` is on and the
  theme's badge rides the country caption's line.
- **The theme's deploy directory was never written to by this lane.** One dev
  plugin, `C:\Users\ethork\.stash\plugins\refract-zzz-fship-dev\`, carrying only
  this lane's `pages-front` bundle. The theme ships this bundle from 1.25.0, so
  two copies of the component are on the page; the id sorts after `refract`,
  Stash loads plugins in descending id order, and this copy registers first and
  wins `patch.instead` on `FrontPage`. The manifest inside the folder is named
  after the plugin id it declares, `refract-zzz-fship-dev.yml`, not after the
  folder. The key and the diagnostic globals are rewritten in the dev copy:
  `refract.ownFrontPage` becomes `refract.fsFront`, `__refractFront` becomes
  `__refractFs`, and `[refract-front] ` becomes `[refract-fs] `. The global
  pattern carries NO word boundary, so `__refractFrontGates` becomes
  `__refractFsGates` too and the theme's copy cannot overwrite the read-out a
  run is about to read.
- **No CSS rule was added, changed or deleted**, so
  `pages-front/dist/refract-front.css` is byte-identical to the theme's and no
  CSS dev plugin was needed. (`git checkout` was used on that file once, because
  a Vite rebuild rewrites its line endings on this autocrlf box and a
  CRLF-only diff is not a change.)
- Probe port **9255**, `PROBE_LANE=front-ship`, a private copy of `probe.js`
  and `stamped.sh` in this session's scratchpad with 9223 changed to 9255 in
  both, and `tools/measure/entity/` copied beside them (round 5's ledger note:
  `stamped.sh` reads `entity/pre-light.js` out of its own directory).
  `PROBE_MEDIA`, `PROBE_RESIZE`, `PROBE_ACTIONS`, `PROBE_HOVER` and
  `PROBE_DRAG` from the shared probe did every input here; nothing was added to
  the harness. The `tools/` junction and `pages-front/node_modules` are links to
  the main tree's, because both are gitignored and do not follow a worktree.
- **Two locked seeds.** `pre-fs-on.js` pins this copy's key "1" and the theme's
  "0"; `pre-fs-off.js` pins both "0", which is the theme's own 1.24 home page
  and the other half of every comparison here. Both pin on
  `Storage.prototype`, refuse every write to either key and record the attempt
  in `window.__seedBlockedWrites`. That list was empty on every run in this log.
- Before the first measurement, `mutation { reloadPlugins }` over the proxy, for
  front-fixes-4's rig note: a dev plugin folder created after the server started
  is invisible until Stash rescans, and a first run then reads exactly like a
  bundle that registered and stood down.

---

## N1: the phone performer card

### What it was

The review measured it: below 600px the theme's performer card is 224 x 338.09
and the canvas's stayed 280 x 420.41, so every phone performer row stood 84px
taller than the theme's and showed a 110px sliver of the next card where the
theme showed two thirds of one. The user's own home page has two performer rows,
so the cost was about a fifth of an 844px phone screen.

### Where the 224 comes from, which is not where the comment said

`row.ts` already had a phone branch, and its comment said "Refract's own rule
takes the card to `width: 100%` below 576px". There is no such Refract rule. The
rule is Stash's own, in `ui/v2.5/src/components/FrontPage/styles.scss`:

    @media (max-width: 576px) {
      .slick-list .scene-card.card, .slick-list .studio-card.card,
      .slick-list .gallery-card.card, .slick-list .image-card.card
        { width: 20rem }
      .slick-list .group-card.card     { width: 16rem }
      .slick-list .performer-card.card { width: 16rem }
    }

and the root size on this instance is 14px, so 16rem is 224 and 20rem is 280.
The scene card does not move because the last rule in that same file,
`.recommendation-row .card.zoom-1 { width: 320px }`, ties `.slick-list
.scene-card.card` on specificity (three classes each) and wins on order; a
home-page scene card carries `zoom-1` and a home-page performer card carries no
zoom class at all. That is the whole of why one of the two cards narrows, which
the review noticed from the outside and this explains from the stylesheet.

The existing branch never fired, because it only narrows a card that does not
fit the strip at all: at 390 the strip is 366px wide and 280 + 10 fits inside
it. It is kept, for a window narrower than any phone, with its comment
corrected.

### Where the breakpoint is, measured rather than assumed

The theme's own rows, `pre-fs-off.js`, reduced motion, dark, one run per width,
every performer card in all three rows measured (75, 75 and 120 cards):

| viewport | theme performer card | cards at that size | theme scene card |
|---|---|---|---|
| 390 | 224 x 338.09 | 120 of 120 | 320 x 191.95 |
| 480 | 224 x 338.09 | 75 of 75 | 320 x 191.95 |
| 540 | 224 x 338.09 | 186 of 186 | 320 x 191.95 |
| 575 | 224 x 338.09 | 186 of 186 | 320 x 191.95 |
| 576 | 224 x 338.09 | 183 of 183 | 320 x 191.95 |
| 577 | **280 x 420.41** | 189 of 189 | 320 x 191.95 |

576 inclusive, 577 not: Stash's `max-width: 576px` exactly. Reduced motion is
not optional for this table. At default motion the theme floats and scales its
Legendary and Perfect tier cards every frame, and the same sweep read widths of
230.27, 232.34, 233.1 and 234.55 alongside the 224, which is the animation and
not a second card size.

### The fix

`phoneCards()` asks the browser the stylesheet's own question,
`matchMedia('(max-width: 576px)')`, and the performer card's rem count becomes
16 when it answers yes. A `matchMedia` rather than `innerWidth <= 576` because
that is the question the stylesheet is asking and the two answers part company
under browser zoom; the width is the fallback if `matchMedia` is missing.
Nothing else moved: the height follows from `cardHeightFor(224)`, which is
`(224 - 2) * 1.5 + 2 = 335` natural, and Stash's 98%-of-the-slide rule then
gives `floor((335 + 10) * 0.98 * 64) / 64 = 338.09`, which is the DOM card's
338.09 to the hundredth and was already right for 280.

The relayout path needed nothing: `component.ts`'s `ResizeObserver` fires on any
change of the row's own width of 1px or more, and crossing 576 always changes it
because `.recommendations-container` drops its 20px side padding at the same
breakpoint.

### Measured: the canvas against the theme's own rows, at every width the review named

Reduced motion, dark, the write guard, one run each through the same dev plugin,
back to back. "before" is `entity-pages` at e8723bf through the same dev plugin
(`python deploy.py base`); "after" is this lane's build. The theme's column is
`pre-fs-off.js`, the theme's own 1.24 home page for the same entities.

| 600 (above the breakpoint, so nothing should move) | before | after | theme |
|---|---|---|---|
| performer card | 280 x 420.41 | 280 x 420.41 | **280 x 420.41** |
| performer row height | 490.19 | 490.19 | **490.19** |
| performer cards fully in view | 2 | 2 | **2** |
| the next card's visible width | 280 of 280, 100% | 280 of 280, 100% | **280 of 280, 100%** |
| scene card | 320 x 192 | 320 x 192 | 320 x 191.95 |
| horizontal overflow / errors | 0 / 0 | 0 / 0 | 0 / 0 |

| 480 | before | after | theme |
|---|---|---|---|
| performer card | **280 x 420.41** | **224 x 338.09** | **224 x 338.09** |
| performer row height | **490.19** | **406.19** | **406.19** |
| performer cards fully in view | 1 | 1 | 1 |
| the next card's visible width | **161 of 280, 57.50%** | **217 of 224, 96.88%** | **217 of 224, 96.88%** |
| scene card | 320 x 192 | 320 x 192 | 320 x 191.95 |
| horizontal overflow / errors | 0 / 0 | 0 / 0 | 0 / 0 |

| 390 | before | after | theme |
|---|---|---|---|
| performer card | **280 x 420.41** | **224 x 338.09** | **224 x 338.09** |
| performer row height | **490.19** | **406.19** | **406.19** |
| performer cards fully in view | 1 | 1 | 1 |
| the next card's visible width | **71 of 280, 25.36%** | **127 of 224, 56.70%** | **127 of 224, 56.70%** |
| scene card | 320 x 192 | 320 x 192 | 320 x 191.95 |
| horizontal overflow / errors | 0 / 0 | 0 / 0 | 0 / 0 |

Every performer number is now the theme's to the hundredth at all three widths,
and the card's size, the row's height and how much of the next card a reader
sees are the same three numbers on both builds.

**What is still not identical, and was not identical before this change
either.** Two divergences show in these tables and neither is this fix's and
neither moved:

- **The scene row is 6.13px taller on the canvas at every width** (263.19
  against 257.06), and its card is 192.00 against the DOM's 191.95. Both are
  front-adopt's recorded finding: slick's own list clips its scene slides six
  pixels shorter than the card plus its margins, the canvas does not reproduce a
  clip nobody chose, and 320 x 3/5 is exactly 192. Because the scene row sits
  above the performer rows, every performer row below it starts 6.13px lower on
  the canvas; the row's own height is identical, which is what this finding was
  about.
- **The performer strip is 1px shorter on the canvas** (372 against 373 at 390
  and 480, 456 against 457 at 600), at every width on both builds, before and
  after.

---

## N3: the empty row wins over the kind

### What it was

`rowBlockReason` asked the questions in this order: the kind first, then loading,
then the count. The kind branch therefore answered for a Studios, Tags,
Galleries, Images, Groups or Markers row whose filter had gone empty, and the
line it wrote named a carousel Stash had never drawn:

    row 3: Stash's carousel, studio rows are not drawn on the canvas

That is commit `26d85f6`'s own finding, which took the "Stash's carousel" prefix
off the empty line, surviving in the one branch that fix did not reach. The
vocabulary was already right and already worked; it was only ever losing a race
of branch order.

### The fix

The count question moves above the kind question, and the loading question above
both, because a count of zero only means "nothing matched" once the query has
answered:

    -  if (cls !== 'unknown' && !classDrawn(cls)) return rowKindReason(cls)
    -  if (props.loading) return REASON_LOADING
    -  if (props.count === 0) return REASON_EMPTY
    +  if (props.loading) return REASON_LOADING
    +  if (props.count === 0) return REASON_EMPTY
    +  if (cls !== 'unknown' && !classDrawn(cls)) return rowKindReason(cls)

Front-fixes-4's reason for putting the kind first was the budget, and the budget
does not go through here at all: it is `budgetIndex(order)` over
`ui.frontPageContent`, which is answered before any row has rendered, so the
order of these three branches cannot move a canvas slot. What the kind branch
bought was an answer on the first render rather than after the query; it now
answers as soon as loading ends, which is still once and still the same on every
load, and a resolving reason writes no line (6.22 rule 2), so nothing in the log
changed for a row that is not empty. One line per row, never two, is why
`loading` had to move above the count as well: a row that answered the kind
first and the emptiness second would have spoken twice.

### Measured, 1440 by 1520, dark, reduced motion, the eleven-row fixture with a Studios row at index 3

`pre-rows11studio.js` is the review's own read-only rewrite of the configuration
response: the user's three rows, then Studios, then seven more scene and
performer rows. The server's own three-entry `frontPageContent` is untouched in
every run. `pre-emptystudios.js` is this lane's, and answers every `FindStudios`
on the page with a count of 0 so Stash renders no row for that entry; it is the
same read-only response rewrite and writes nothing.

| | before | after |
|---|---|---|
| rows in the configuration | 11 | 11 |
| rows in the document | **10** | **10** |
| lines in the log | 11 | 11 |
| line 3 | `Stash's carousel, studio rows are not drawn on the canvas` | **`nothing matched, so Stash draws no row here`** |
| every other line | identical | identical |
| canvases | 8 | 8 |
| canvas rows | 0-7 | 0-7 |
| budget, drawable rows | 8, 10 of 11 | 8, 10 of 11 |
| lines in document order / duplicates | yes / none | yes / none |
| horizontal overflow / uncaught errors / console errors | 0 / 0 / 0 | 0 / 0 / 0 |

Stash drew ten rows and the log now says so about all eleven entries: the ten it
can see and the one that went.

### And the three cases that had to stay as they were

All on the candidate build, same page size and mode:

| page | lines | the line the case is about |
|---|---|---|
| eleven rows, Studios at 3, **not** empty | 11, in order | `row 3: Stash's carousel, studio rows are not drawn on the canvas` |
| the user's three rows, `FindScenes` answered as count 0 | 3, in order | `row 0: nothing matched, so Stash draws no row here` |
| the nine-row page, one row of each kind | 9, in order | the six kind lines unchanged |

Eleven rows with a Studios row that has content still has 11 rows in the
document, 8 canvases on document rows 0, 1, 2, 4, 5, 6, 7, 8 and the same budget
of 8 over 10 drawable rows, which is front-fixes-4's finding intact.

### The picture

`shots/n1-390-canvas-before.png`, `shots/n1-390-canvas-after.png` and
`shots/n1-390-theme.png`, all 390 by 844, dark, reduced motion, the same three
rows, taken through the same dev plugin minutes apart.

Before, the second performer card is a sliver and the "fav" row heading is
pushed down against the bottom dock, half hidden by it. After, the second card
is two thirds visible and the heading sits clear above the dock, which is where
the theme's shot has it. The two after shots differ from each other only in the
6.13px the scene row above them contributes.

### The card goes back, and it goes back through a real resize

`PROBE_RESIZE` walks the viewport through each size with a settle, which is the
run the card size had never had: everything above is a cold load at one width.

| run | sizes walked | performer `cardW` at the end |
|---|---|---|
| `rz-up` | 390, then 1600 | **280** |
| `rz-down` | 1600, then 390 | **224** |
| `rz-loop` | 390, 1600, 390, 1600 | **280** |

The row rebakes because `cardW` changed, which before this fix only happened in
a window narrower than one card. It costs nothing on the frame and it is the
path `relayout` was written for.

---

## What did not regress

All on the two-commit build through the same dev plugin, dark, reduced motion,
the write guard, the user's own three rows unless a fixture is named.

### Determinism, the three-row page

1440 by 1520, three cold loads:

| | run 1 | run 2 | run 3 |
|---|---|---|---|
| rows / canvases | 3 / 3 | 3 / 3 | 3 / 3 |
| canvas rows | 0, 1, 2 | 0, 1, 2 | 0, 1, 2 |
| row heights | 282.80, 509.80, 509.80 | the same | the same |
| hit anchors / hosts / flips / favourites | 24 / 24 / 16 / 16 | the same | the same |
| log lines, in order, no duplicate | 3, yes, none | the same | the same |
| a row that says it drew without a canvas, or the reverse | none | none | none |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` | the same | the same |
| star precision read at mount | `tenth` | `tenth` | `tenth` |
| PixiJS warnings / uncaught errors / console errors | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| horizontal overflow / contexts refused | 0 / 0 | 0 / 0 | 0 / 0 |
| document nodes | 726 | 752 | 799 |

The node count is the only number that moves, and it moves for the reason
front-back recorded: the third row is a saved filter whose order is not stable
between loads, so its content is not the same three cards twice. Every
structural invariant is identical.

### Determinism, the eleven-row page

1440 by 1520, `pre-rows11studio.js`, three cold loads:

| | run 1 | run 2 | run 3 |
|---|---|---|---|
| rows | 11 | 11 | 11 |
| canvases | 8 | 8 | 8 |
| canvas rows | 0, 1, 2, 4, 5, 6, 7, 8 | the same | the same |
| rows handed back | 3, 9, 10 | 3, 9, 10 | 3, 9, 10 |
| row heights | 282.80, 509.80, 509.80, 376.69, 282.80, 509.80, 509.80, 282.80, 282.80, 509.80, 500 | the same | the same |
| log lines, indices, order | 11, 0-10, in order | the same | the same |
| duplicates / mismatches / empty rows | none / none / none | none / none / none | none / none / none |
| budget, drawable rows | 8, 10 of 11 | 8, 10 of 11 | 8, 10 of 11 |
| PixiJS warnings / contexts refused | 0 / 0 | 0 / 0 | 0 / 0 |
| document nodes | 13,960 | 13,958 | 13,937 |

**Two runs were thrown away and re-taken, and why.** A third eleven-row run read
24 log lines with duplicate indices, five mismatches and
`Uncaught SyntaxError: Identifier 'StatsEnhancer' has already been declared
@plugin/stats_enhancer/javascript` beside the same for Ascension's `TIER_GATES`.
That is Stash re-injecting every plugin's script into an open document, which
another lane's `reloadPlugins` does while six ship lanes share one server: the
page mounted twice and the log holds both mounts. The run above is the re-take
on a quiet server, and the two mounts are worth writing down because a lane that
meets this will read it as its own non-determinism.

Some runs also record one or two `rej Invariant Violation: An error occurred!`
rejections. That is the write guard answering stash-tv's `ConfigurePlugin` with
`{"data":{}}` and Apollo objecting to the missing field, which is round 5's own
ledger row seen from the rejection side rather than the `console.error` side. It
is the rig, and it appears on both builds.

### The `ResizeObserver` notice a resize run records

A `PROBE_RESIZE` run records one `ResizeObserver loop completed with undelivered
notifications` per resize step on the window's `error` handler: two on a
two-step walk, four on a four-step walk. It is Chrome's own benign notice for an
observer callback that dirtied layout, not an exception from the bundle: no
`console.error` accompanies it and the row comes out at the right size. Every
cold load in this log records zero.
