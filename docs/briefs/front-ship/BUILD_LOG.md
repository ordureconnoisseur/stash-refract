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
| N1, follow-up: the relayout leaves the observer's callback | `518f4a2` | a resize across the breakpoint raised one benign `ResizeObserver` notice per step, which the base build never did |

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
| up | 390, then 1600 | **280** |
| down | 1600, then 390 | **224** |
| loop | 390, 1600, 390, 1600 | **280** |

Six runs, three before the `requestAnimationFrame` below and three after, all
six the same card size at the end.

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

A fourth cold load, taken after the `requestAnimationFrame` change below, reads
the same: 3 rows, 3 canvases on 0, 1, 2, row heights 282.80 / 509.80 / 509.80,
24 hit anchors, 16 flips, 16 favourites, 3 log lines in order, the same card
signature, 0 PixiJS warnings, 0 errors, 0 overflow, 741 nodes.

### Determinism, the eleven-row page

1440 by 1520, `pre-rows11studio.js`, three cold loads:

| | run 1 | run 2 | run 3 | run 4 |
|---|---|---|---|---|
| rows | 11 | 11 | 11 | 11 |
| canvases | 8 | 8 | 8 | 8 |
| canvas rows | 0, 1, 2, 4, 5, 6, 7, 8 | the same | the same | the same |
| rows handed back | 3, 9, 10 | 3, 9, 10 | 3, 9, 10 | 3, 9, 10 |
| row heights | 282.80, 509.80, 509.80, 376.69, 282.80, 509.80, 509.80, 282.80, 282.80, 509.80, 500 | the same | the same | the same |
| log lines, indices, order | 11, 0-10, in order | the same | the same | the same |
| duplicates / mismatches / empty rows | none / none / none | none / none / none | none / none / none | none / none / none |
| budget, drawable rows | 8, 10 of 11 | 8, 10 of 11 | 8, 10 of 11 | 8, 10 of 11 |
| PixiJS warnings / uncaught errors / contexts refused | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| document nodes | 13,960 | 13,958 | 13,958 | 13,926 |

Run 3 is a re-take and run 4 is a fourth sample; the paragraph below says why.

**One run was thrown away and re-taken, and why.** A third eleven-row run read
24 log lines with duplicate indices, five mismatches and
`Uncaught SyntaxError: Identifier 'StatsEnhancer' has already been declared
@plugin/stats_enhancer/javascript` beside the same for Ascension's `TIER_GATES`.
That is Stash re-injecting every plugin's script into an open document, which
another lane's `reloadPlugins` does while six ship lanes share one server: the
page mounted twice and the log holds both mounts. Run 3 in the table is the
re-take, and the two mounts are worth writing down because a lane that meets
this will read it as its own non-determinism.

Some runs also record one or two `rej Invariant Violation: An error occurred!`
rejections. That is the write guard answering stash-tv's `ConfigurePlugin` with
`{"data":{}}` and Apollo objecting to the missing field, which is round 5's own
ledger row seen from the rejection side rather than the `console.error` side. It
is the rig, and it appears on both builds.

### The row still moves the same way, at the phone width

`PROBE_DRAG`, a real pointer press, move and release of 360px in 24 steps, on
the first performer row at 390, canvas against the theme's carousel. The row was
the one whose card size changed, so this is the gesture on the narrow card.

| gesture | the canvas row | the theme's carousel |
|---|---|---|
| drag forward 360 | **performer 1765** | performer 1765 |
| drag back 360 | **performer 1739** | performer 1739 |

The undragged scene row above reads the same scene on both builds. The third row
is the saved filter whose order is not stable between loads, so its resting card
differs between two runs of either build and is not a comparison. The resting
card's left inset is 5 on the canvas and 6 on slick, which is slick rounding its
own translate after a drag and is what it was before this change.

### The hover preview still runs, at the phone width

`PROBE_ACTIONS` at 390: a real pointer off the row, onto the first scene card,
down onto its scrubber strip, then off.

| step | reading |
|---|---|
| on the card | **active**, scene 199138, `/scene/199138/preview` |
| attached / drawn / loaded / paused | true / true / true / **false**, time 2.72 |
| on the scrubber strip | still active, still drawn, time 3.93 |
| off the card | **active false, attached false, drawn false** |

0 uncaught errors. The scene card is the one this fix did not resize; the
preview is here because it is on the list of things that had to still pass at
the width the fix changed.

### The badge lands where the theme's does at 390, card by card

The ruling asked for the badge as well as the box. The canvas host's
`.card-section` IS the badge's row, so its y is where a badge lands whether
Ascension badged that card or not. Every card with a caption on both builds at
390, matched by performer id, one run each:

| performer | canvas badge row y | theme caption y | out by | the theme card's stat strip |
|---|---|---|---|---|
| 1739 | 278.28 | 278.70 | **-0.42** | 36.42 |
| 1764 | 278.28 | 278.70 | **-0.42** | 36.42 |
| 1765 | 278.28 | 278.70 | **-0.42** | 36.42 |
| 1766 | 278.28 | 278.70 | **-0.42** | 36.42 |
| 191 | 278.28 | 277.58 | **+0.70** | 36.42 |
| 267 | 284.67 | 283.27 | **+1.40** | 30.73 |
| 1763 | 314.00 | 318.63 | -4.63 | **no strip at all** |

Six of the seven are within 1.40px and four of those within half a pixel. The
seventh is the one card on the page with nothing in its stat strip, and it is
out by the same -4.63 at 1440, so it is not a phone number: it is finding N4,
which section N4 below measures and does not fix.

A separate run measured Ascension's own badge rather than the row it rides, and
the two performers that run badged on both builds read **+0.70** (performer 164)
and **+7.30** (performer 911). Different ids, because each build badges only the
cards in its own slide window and Ascension badges the canvas's 3 against the
theme's 39 at this width; same finding, which is N4's.

### The popovers still open in the same place, at the phone width

`PROBE_ACTIONS`, a real pointer off the row, onto the first scene card's
performer avatar, off again, then onto its tag pill. 390, the canvas row against
the theme's DOM row.

| | the canvas row | the theme's DOM row |
|---|---|---|
| performer portal | `--card --show` | **identical** |
| its content | `<img src="/performer/702/image">` plus `Asteria Jade` | **identical, byte for byte** |
| its box | 8, 239.08, 140 x 211.19 | 8, **239.06**, 140 x 211.19 |
| tag portal | `--show` | **identical** |
| its box | 8, 108.38, 280 x 102 | 8, **108.86**, 280 x 102 |
| its chips | 12, from `/tags/58 Big Dick` | **identical list** |
| uncaught errors | 0 | 0 |

The performer portal is within 0.02px and the tag portal within 0.48px, on the
same card, with the same content and the same chips. Both open off the SCENE
row, whose card this fix did not touch; they are here because they are on the
list of things that had to still pass at the width the fix changed.

### The back still turns on the narrow card

`PROBE_ACTIONS` at 390: a real pointer onto the first performer card, a shot of
its face clipped to the card's own box, a real click on the flip control, a shot
of the back, a second click, a shot of the face again.
`shots/n1-390-back-face.png`, `shots/n1-390-back-turned.png` and
`shots/n1-390-back-returned.png` are the three frames, all 224 by 339, and the
card turns, draws its back inside the narrow card and comes back to the same
face. Ten hosts on the page, 0 uncaught errors.

### A `ResizeObserver` notice the resize run found, and the frame that removes it

The resize runs above recorded something the cold loads never had: one
`ResizeObserver loop completed with undelivered notifications` per resize step
on the window's `error` handler, two on a two-step walk and four on a four-step
walk. The same walks on the base build record **zero**, so it was this change's,
and the cause is that this change gives the strip a second height. `relayout`
writes `--refract-front-h` on the very element the observer is reporting on;
below 576 that value is 373 and above it 457, so the box changes during the
delivery and Chrome raises the notice. Above the breakpoint, where the height
never moved, the write was a no-op and nothing was raised.

It is benign, the row still comes out at the right size, and no `console.error`
goes with it. It is also an error event this page did not use to raise, so the
relayout moved out of the observer's callback into one `requestAnimationFrame`,
coalesced so a burst of notifications costs one relayout, and cancelled on
unmount.

| | base build | this lane, before the frame | this lane, after the frame |
|---|---|---|---|
| 390 then 1600, error events | 0 | **2** | **0** |
| 1600 then 390, error events | 0 | **2** | **0** |
| 390, 1600, 390, 1600, error events | not run | **4** | **0** |
| performer `cardW` at the end of each | 280 then 280 | 280, 224, 280 | 280, 224, 280 |
| console errors, any of them | 0 | 0 | 0 |

---

## N4: Ascension's badge, and what the measurement says the cause is

**Not shipped.** The ruling staged this behind the grid-ship lane exporting
`badgeRow` and `captionRowH` from `grid/src/grid.ts` and the overseer saying so.
At the time of writing `entity-pages` is at 385be52 and `grid/src/grid.ts` there
still exports neither, and no message has come. Nothing here changed a line of
code; what follows is the measurement taken while waiting, because it does not
agree with the review's proposed cause and the next lane should not start from
the wrong end.

### What the review found

Ten badged cards matched by performer id across four runs: seven agreed on the
badge's y at 354.20 and three did not, by 5.72 or 6.60px. The theme showed two
positions, 354.20 and 348.48; the canvas showed 354.20 and 360.80. The proposed
cause was the copied `badgeRow` and `captionRowH` in `pages-front/src/card-hosts.ts`
drifting from `grid/src/grid.ts`.

### The two copies are identical, and the divergence is not in them

`captionRowH` and `badgeRowFor` in `card-hosts.ts` are line-for-line the same
computation as `captionRowH` and `badgeRow` in `grid/src/grid.ts`, comments
aside. Exporting them is still right, for the reason front-adopt and front-back
both gave, but it will not move a pixel: the two copies cannot have drifted,
because they have not diverged.

### What the DOM card's own numbers say

1440 by 1520, dark, reduced motion, the theme's own rows, all 105 badged cards
(35 distinct performers, each cloned by slick):

| theme badge y | cards | that card's `.stash-perf-stats` height | that card's `.card-section` height |
|---|---|---|---|
| 354.20 | 93 | **42.11** | 73.59 |
| 348.48 | 12 (4 distinct) | **47.83** | 79.31 |

47.83 minus 42.11 is **5.72**, which is the divergence exactly. The chin is a
bottom-anchored flex column, so a taller stat strip pushes the caption's line,
and the badge on it, up by the strip's own extra height. Neither `badgeRow` nor
`captionRowH` is a function of the strip's height on the DOM side at all: the
DOM badge simply rides `.stash-perf-country`, wherever the chin puts it.

The strip's height is the theme's own per-card pill scale
(`--pc-badge-scale`, `16_playing_card.css`): a card whose pills fit at full size
keeps 47.83 and a card whose pills have to step down lands on 42.11.

### And the canvas's

The canvas's caption line is `plate.ts`'s, and it is the same function of the
same thing:

    stripTop = drawPills(...)          // = h - STRIP_BOTTOM - PILL_H * scale - 5.89
    baseline = stripTop - COUNTRY_BOTTOM_GAP + rem(COUNTRY_SIZE)
    country hit y = baseline - rem(COUNTRY_SIZE) = stripTop - COUNTRY_BOTTOM_GAP

so the canvas's caption line moves with `scale` exactly as the DOM's moves with
`--pc-badge-scale`. `badgeRowFor` takes that hit's `y` unchanged, which means
the shim is a faithful report of where the canvas drew its own caption. **The
two builds disagree about the pill scale on some cards, and the badge is where
that shows.** That is `drawPills` in `grid/src/plate.ts` against
`16_playing_card.css`, and neither is this bundle's.

### Measured, per performer id, on the cards both builds badge

Every badged card on both builds, matched by id, one run each:

| width | shared badged ids | badge y, canvas against theme |
|---|---|---|
| 1440 | 168, 504, 55 | **0.00, 0.00, 0.00**; x within 0.02, width identical |
| 390 | 164, 911 | **+0.70**, **+7.30** |

At 1440 every shared card agrees to the hundredth, which is what "seven of ten
agree" looks like when the three that do not are not in the canvas's slide
window. At 390 the two builds still split into two positions each, and they are
not the same two: the theme's are 277.58 (34 cards) and 283.27 (5), and the
canvas's are 278.28 and 284.88. The 0.70 between the two majorities is a
constant at the 224px card and is zero at the 280px one, so it is the two pill
scales parting company at the narrow card rather than anything the phone fix
introduced: before the fix the canvas card at 390 was 280 wide and there was no
comparison to make.

### Every card's caption line, not just the badged ones

The canvas host's chin IS the badge row, so its `.card-section` y is where a
badge would land on every card whether Ascension badged it or not. 1440, one
run, all sixteen hosts on the page:

| canvas caption line | cards |
|---|---|
| 347.81 | 1 (performer 704) |
| **354.20** | **13** |
| 360.80 | 1 (performer 911) |
| 396.31 | 1 (performer 1763) |

Four positions, not two, and they line up with the theme's own two in the way
the mechanism predicts rather than the way a drifted constant would:

- **704 is in the theme's raised group too** (348.48 against the canvas's
  347.81, **0.67px**), so on that card the two builds agree that the caption
  rides higher and disagree only about the last two thirds of a pixel.
- **911 is in the theme's 354.20 group** and the canvas puts it at 360.80,
  which is the +6.60.
- **1763 at 396.31** is 42px below the rest, which is the branch that runs when
  no pill in the strip has a value: `stripTop` stays `h - STRIP_BOTTOM` because
  `drawPills` is never called, so the caption sits where the strip would have
  been. A card with nothing in its strip is the one case the review could not
  find on screen, and it is on screen here.

A drifted copy of `badgeRow` would move every card by the same amount. These
move by four different amounts, in both directions, and agree with the theme on
the majority. That is two strip heights disagreeing, not two copies of one
function.

### And the two builds' caption lines, matched by performer id

The same expression on both builds, 1440, one run each, every card on the page
with a caption. Ten performers appear on both:

| performer | canvas caption y | theme caption y | out by | the theme card's stat strip |
|---|---|---|---|---|
| 165 | 354.20 | 354.20 | **0.00** | 42.11 |
| 267 | 354.20 | 354.20 | **0.00** | 42.11 |
| 1739 | 354.20 | 355.33 | -1.13 | 42.11 |
| 1759 | 354.20 | 355.33 | -1.13 | 42.11 |
| 1760 | 354.20 | 355.33 | -1.13 | 42.11 |
| 1764 | 354.20 | 355.33 | -1.13 | 42.11 |
| 1766 | 354.20 | 355.33 | -1.13 | 42.11 |
| 1762 | 354.20 | 349.61 | **+4.59** | **47.83** |
| 1765 | 354.20 | 349.61 | **+4.59** | **47.83** |
| 1763 | 396.31 | 400.94 | **-4.63** | **no strip at all** |

Read down the last two columns together. Every card whose theme strip is 42.11
is within 1.13px. Both cards whose theme strip is 47.83 are out by the same
+4.59. The card with no strip is out by -4.63 in the other direction. The error
is a function of the strip, card by card, which is the claim; it is not a
constant, which is what a drifted copy would give.

The residual 1.13px on five of the seven 42.11 cards is a second and smaller
disagreement of the same kind, inside the caption's own line rather than the
strip below it, and it is the one the copied `captionRowH` could plausibly be
part of: the canvas asks the browser to resolve `--fs-sm` (11.2) while the
theme's caption is set in `--fs-xs` (10.08) with `line-height: 1`. That is
worth a look when the export lands. It is not the 5.7 to 6.6 the review saw.

### What the next lane needs

1. The export, which is right and is still owed.
2. A ruling on the real cause, which is one pill-strip height computed in
   `grid/src/plate.ts` (`drawPills`, `BADGE_STEPS`, `PILL_H`, `STRIP_BOTTOM`)
   and another computed by `refract.js` and `css/16_playing_card.css`
   (`--pc-badge-scale`). Both are outside `pages-front/` and outside this
   lane's bundle. Closing the badge to 0.1px means making those two agree, or
   giving the canvas host a strip height it did not compute itself.
3. The smaller 1.13px, which IS inside the copied code and can be looked at
   with the export: `captionRowH` resolves `--fs-sm` (11.2) where the theme's
   caption is `--fs-xs` (10.08) at `line-height: 1`. Whether that is the 1.13
   needs measuring rather than asserting, which is why it is a question here
   and not a fix.

**What this lane did NOT do, deliberately.** It did not edit `grid/src/`, it
did not consume an export that does not exist, and it did not change
`badgeRowFor` on a hypothesis. A fix to a number whose cause is in another
lane's file, measured wrong, would have to be un-picked by whoever measures it
right.

---

## Notes for the template, and for the next lane here

1. **`row.ts`'s phone comment named the wrong stylesheet.** It said the card's
   `width: 100%` below 576px was "Refract's own rule". There is no Refract rule
   for it; it is Stash's `FrontPage/styles.scss`, and the two cards narrow
   differently there for a specificity reason the comment now carries. A
   measurement that starts from a comment starts in the wrong file.
2. **Reduced motion is not optional when measuring a theme card's box.** The
   theme animates its Legendary and Perfect tier cards, so a width sweep at
   default motion reports four card sizes where there are two, and the extra
   ones look exactly like a second breakpoint.
3. **A `ResizeObserver` callback that writes a custom property back onto the
   observed element raises a window error on Chrome** as soon as that property
   genuinely changes the box. It cost nothing for as long as the value never
   moved. One `requestAnimationFrame` is the whole remedy; the lane template's
   measure list should count error EVENTS as well as `console.error`, because
   this one raised no console error at all.
4. **Two of this lane's own background runs raced for port 9255 and each other's
   retries.** The template's warning is about other lanes; a lane that queues
   its own suites behind an `until` loop can collide with itself just as well.
   One queue per port.
5. **A concurrent `reloadPlugins` from another lane re-injects every plugin's
   script into an open document**, which mounts the page a second time and puts
   two full row logs in one console. It reads exactly like non-determinism. The
   tell is `Uncaught SyntaxError: Identifier '<something>' has already been
   declared @plugin/<name>/javascript`.
6. **`__refractFront` is an object, not a function**, while
   `__refractFrontGates` is a function. An expression that calls the first gets
   `null` and a probe that reports `preview: null` looks like a broken preview.
7. `PROBE_WAIT` defaults to `.refract-ph`, which the owned front page never
   renders, so every run in this log carries one `WARN .refract-ph never
   appeared`. It is the default selector, not the page.

---

## Nothing reached the database

After the last run, the server's `{ configuration { ui } }` holds ten top-level
keys and 52 under `refract`, **none of them an `own*`, `webgl*` or `fsFront`
key**; the string `fsFront` does not appear anywhere in the response.
`frontPageContent` still has its three entries and `ratingSystemOptions` is
still `{starPrecision: tenth, type: stars}`. `window.__seedBlockedWrites` was
empty on every run, which is the bundle saying from its own side that it never
wrote either key. The write guard swallowed stash-tv's own `ConfigurePlugin` and
refract.js's settings sync and nothing else. The theme's deploy directory was
never written to; the only plugin folder this lane created is
`refract-zzz-fship-dev`, and it was removed when the lane finished.

## What is left

- **N4**, for the two reasons its own section gives: the export it was staged
  behind is not on `entity-pages`, and the cause the measurement finds is in
  `grid/src/plate.ts` and `css/16_playing_card.css` rather than in this bundle.
- **`__refractFrontGates().config.ascension`**, the dead field round 5's ledger
  asked to remove. It is declared at `grid/src/settings.ts:168` and set at line
  195, and it is read nowhere in `grid/`, `grid-scenes/`, `grid-entities/` or
  `pages-front/` (re-checked on this tree). `grid/src/` is not this lane's to
  edit, so the one-line removal belongs to the grid plate's owner.
- **The round-4 and round-5 harness asks**, still outstanding and still not
  this lane's file: `PROBE_MODS` and `PROBE_TARGETS`, the `scroll` step using
  `Input.synthesizeScrollGesture`, and `PROBE_MEDIA` being applied before the
  settle rather than after.

