# front-fixes-3 build log

The round-3 home-page review's four build findings that live in this bundle,
plus the one line of `refract.js` that finding 3 turned out to need. Findings 2
and 6 are in the shared `grid/src` plate and belong to grid-fixes-4 this round,
so nothing here touches `grid/`.

Branch `front-fixes-3`, worktree
`C:\Users\ethork\Projects\stash-refract-frontfix3`, based on `entity-pages`
at 72a6c4a. Review: `docs/briefs/review3-front/REVIEW.md`. Round 2's fix lane,
whose rig this reuses: `docs/briefs/front-fixes-2/BUILD_LOG.md`. The theme half
of round 2: `docs/briefs/theme-polish-2/BUILD_LOG.md`, item 3.

| finding | commit | what it was |
|---|---|---|
| 4, the canvas count varies past eight rows and a row can render empty | `5d6aa5b` | the budget was a rank among rows that want one, and wanting is a function of time |
| 1, the studio logo and the avatar have no hover and cancel the card's | `fbdfb23` | the sub-links are siblings of the hit rect, so entering one leaves the card |
| 3, one drag moves the row a page plus a card | `9c59984` | `.refract-front-list` IS a `.slick-list`, so both drag handlers ran |
| 5, the log's row indices are not document order and it contradicts the screen | `4b53877` | the index was mount order and the drawing line was written by the gate |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, the REAL database,
  read only. Dark, not lite. The user's live card configuration off the body,
  unchanged all round; card signature
  `tR--s-------------|t|rating,age,o,scenes`.
- **The theme's deploy directory was never written to.** The reviewed build is
  what is deployed: `refract.js` `230306e40c49`,
  `pages-front/dist/refract-front.js` `c522d0873073` and
  `pages-front/dist/refract-front.css` `9aa7d8e1dba0`, each the sha256 of the
  deployed file with `\r` stripped, and each byte-identical to this worktree's
  base commit 72a6c4a.
- One dev plugin, `C:\Users\ethork\.stash\plugins\refract-zz-ff3-dev\`,
  carrying only this lane's `pages-front` bundle. The theme ships this bundle
  from 1.25.0, so two copies of the same component are on the page; the id
  sorts after `refract` and Stash loads plugins in descending id order, so this
  copy registers first and wins `patch.instead`. The setting key and the
  diagnostic globals are rewritten in the dev copy the way round 2's lane did
  it: `refract.ownFrontPage` becomes `refract.ff3Front`, `__refractFront`
  becomes `__refractFf3` and `__refractFrontGates` becomes `__refractFf3Gates`.
  **The last of those three was round 2's rig with a bug in it**: round 2's
  rename carried a word boundary, so `__refractFrontGates` was NOT renamed, the
  theme's copy loads last and overwrote it, and the budget read-out a run
  printed was the theme's stood-down copy rather than the lane's. Caught here
  because the read-out showed three slots on an eleven-row page.
- Every seed locks BOTH keys on `Storage.prototype`, `refract.ff3Front` on and
  `refract.ownFrontPage` off, so the theme's copy is told to stand down rather
  than left to a default. Every run reports `laneRows: N, themeRows: null` and
  the theme's copy logs `falling back to the theme front page: setting off`.
  **No prescript drops a registration**, per the grid-fixes-4 note relayed
  mid-lane: the discriminator is the renamed global inside the drawn output, so
  a stand-down cannot be faked by a rig that silenced the wrong copy.
- No CSS rule was added, changed or deleted, so no CSS dev plugin was needed:
  both hover states are drawn on the canvas. `pages-front/dist/refract-front.css`
  is byte-identical to the theme's.
- Probe port **9255**, `PROBE_LANE=front-fixes-3`, a private copy of `probe.js`
  and `stamped.sh` in this session's scratchpad. The write guard on every run.
  The shared `PROBE_HOVER`, `PROBE_DRAG` and `PROBE_MEDIA` did every input in
  this log; nothing new was added to the harness.
- After the last run the server's `configuration { ui }` holds 52 `refract.*`
  keys, **none** of them an `own*`, `webgl*` or `ff3*` preview key,
  `frontPageContent` still has its three entries and `ratingSystemOptions` is
  still `{starPrecision: tenth, type: stars}`. Nothing was written.

### Two rig notes

**Node counts on this box are not the documented 449.** Five other lanes have
dev plugins deployed to this Stash and they inject into the same document; the
three-row page reads 442 to 446 depending on the hour. The invariant that means
anything is a base build and a candidate build measured back to back through
the same dev plugin, which is what the finding 4 section does.

**`pages-front/dist` will conflict on merge.** `entity-pages` has moved since
72a6c4a: `grid/src/plate.ts` changed in 21c4958 and `pages-front/dist` was
rebuilt there. This lane's dist is built against the plate as at 72a6c4a.
Resolve by rebuilding, never by merging dist text.

---

## Finding 4: the budget is assigned by document index, and a row that cannot draw falls back

Commit `5d6aa5b`, committed first and alone, as the review ranks it.

### What it was

The gate granted a row a context if its **rank among the rows that want one**
was inside the budget. `wants` is a function of time: a row reports `still
loading` until its own query lands, so a rank taken early counts only the rows
that have landed and hands a context to a row further down the page. When the
missing row lands it takes the rank back, the holder unmounts, and the holder's
context comes back one event loop AFTER the newcomer asked for one. The
newcomer meets a full page and reports `this row could not take a WebGL
context`. That is the message the review saw two to four times a load, on rows
that varied, alongside a `past the page limit` count that never varied.

The retry that existed to recover from that race is what produced the empty
row. `markRowFailed` kept the row's rank and cleared the failure on the next
budget change, so the gate said "draw" a second time; React re-rendered the
SAME carousel component, whose mount effect has no dependencies and therefore
did not run again, and the row sat on the page as a heading over a dead strip.

### The fix

1. **A row draws if its document index is inside the budget.** No rank, no
   comparison with other rows, nothing that changes when another row finishes
   loading. The first `budget` rows get a canvas and every row below them
   renders Stash's own carousel. A row handed back for a look reason still
   spends its index; that is the price of the guarantee and it is itself
   deterministic.
2. **Nothing is granted until the row order query has answered.** The document
   index comes from `ui.frontPageContent`, read on the page's one query. A row
   granted on ask order and re-ranked into document order a moment later is the
   same displacement by another route, so the gate says `the row order has not
   arrived yet` until the answer is in, either way: a failed query answers too,
   and the read-out says which it used.
3. **The budget is the page's share minus the canvases already on the
   document.** `MAX_CONTEXTS` is 8 and a browser drops the oldest live context
   past about sixteen, silently, which is a row that went blank rather than
   anything a `catch` sees. Every canvas on the document at mount that is not
   one of ours counts against the budget. Every canvas, not only a WebGL one:
   there is no way to ask a canvas whether it holds a context without creating
   one, and a 2D canvas costing a row of budget it did not need is the safe
   direction to be wrong in.
4. **A row that cannot take a context, or that loses one later, renders Stash's
   carousel and stays there.** No retry. A `webglcontextlost` listener on the
   row's own canvas takes the same path, because a context the browser drops
   after the fact is the empty strip again by another route, and it is the only
   event that says so.

### Fifteen cold loads of the eleven-row page, 1440x1520

The eleven-row configuration is injected read-only into the configuration
response the way rounds 1, 2 and 3 did it; nothing was written and the server's
list still has three entries.

| | before (72a6c4a) | after |
|---|---|---|
| canvases drawn | **8 eleven times, 7 three times, 6 once** | **8, fifteen times** |
| rows that fell back | 8,9,10 eleven times; 7,8,9,10 three times; **2**,7,8,9,10 once | **8, 9, 10, fifteen times** |
| loads with an empty row | **2** (row 7 at 500px, a heading with nothing under it) | **0** |
| `this row could not take a WebGL context` | **3 or 4 every load** | **0 every load** |
| `past the page limit of 8 canvas rows` | 3 every load | 3 every load |
| hit anchors | 64, 56 or 48 | **64, fifteen times** |
| uncaught errors | 0 | 0 |

Four distinct outcomes over fifteen loads before, one after. The load that fell
back on row **2** is the review's worse case reproduced: that row is the user's
own `fav` saved filter, inside the first three rows of their real page, and
which of the top rows was the owned surface changed between two loads of the
same page. It is the row that registers last, because a `SavedFilter` row does
not exist until `useFindSavedFilter` returns, and under the new gate it is
granted its index 2 on every one of the fifteen loads.

The same fifteen loads were run again on the final build, after findings 1, 3
and 5 landed: **15 of 15 identical**, 8 canvases, fallbacks 8, 9 and 10, no
empty row, 0 context failures, 0 errors.

### The three-row page is unchanged

Base build and candidate build alternating through the same dev plugin, four
loads each, in the same ten minutes:

| | base | candidate |
|---|---|---|
| document nodes | 446, 446, 446, 446 | 446, 446, 446, 446 |
| canvases | 3 | 3 |
| hit anchors | 24 | 24 |
| sub-links | 17 | 17 |
| favourite buttons | 16 | 16 |
| DOM cards | 0 | 0 |
| row heights | 282.80 / 509.80 / 509.80 | 282.80 / 509.80 / 509.80 |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` | the same |
| horizontal overflow | 0 | 0 |
| uncaught errors | 0 | 0 |

446 rather than the documented 449 is the box, not the bundle: see the rig note
above. The two builds are identical to the node on the same minute, which is
the invariant.

### The budget counts what is already on the page

Two canvases injected into the document before the page mounts, standing in for
a grid's, on the eleven-row page:

| | value |
|---|---|
| `limits` | `{budget: 6, share: 8, foreign: 2, contentRows: 11}` |
| canvases the page drew | **6** |
| rows that fell back | **6, 7, 8, 9, 10** |
| canvases live on the document | 8 |
| the log | `row 6: past the page limit of 6 canvas rows`, and the same for 7 to 10 |
| uncaught errors | 0 |

With no foreign canvas the same page reads `{budget: 8, foreign: 0}` and draws
eight, which is every other run in this log.

### A context lost after the row was drawing

Forced with `WEBGL_lose_context` on row 0's own canvas, three-row page, 1440:

| | before | after |
|---|---|---|
| row 0 after the loss | **1 canvas, 0 cards, 282.8px** | **0 canvases, 75 cards, 276.67px** |
| what a user sees | a strip painting nothing | Stash's own carousel |
| rows 1 and 2 | untouched | untouched |
| uncaught errors | 0 | 0 |

`shots/f4-context-lost.png`: the same row, same forced loss, before above and
after below. The top frame is the finding.

---

## Finding 1: the studio logo and the performer avatar answer the pointer

Commit `fbdfb23`.

Every sub-link is a SIBLING of the card's hit rect rather than a child of it,
because a link inside a link is not a thing HTML has, so the pointer entering a
sub-link leaves the hit and the canvas took the card's hover off. The theme's
own card does not do this: Stash's studio overlay sits inside
`.scene-card-link`, so hovering it is hovering the card.

Two changes, and the second is the one the review asked for by name:

- The sub-links hold the card's hover while the pointer is on them. The two
  boundary events arrive in one batch, leave before enter, so the rim never
  goes cold between them. The favourite button on a performer card gets the
  same treatment, for the same reason and by the same mechanism.
- Each sub-link has a state of its own, in the theme's own vocabulary rather
  than a new one. **The studio logo brightens**: Stash draws
  `.studio-overlay` at `opacity: 0.75` and the hover takes it to full, which is
  the smallest true statement available on an element the theme itself gives no
  hover state, because it does not need one. **The avatar warms its ring**:
  `.stash-performer-link:hover .stash-performer-avatar` takes
  `border-color: var(--accent)` and `box-shadow: 0 0 16px rgba(accent,0.45)`,
  so that is the ring and that is the halo, baked once per row with the 2D
  canvas's `shadowBlur` like every other static texture here and drawn as a
  sprite over the avatar. Nothing is stroked per frame and the picture
  underneath is untouched.

The theme also scales its avatar by 1.18 on hover. That is not reproduced: the
DOM ring would leave the painted circle behind it, and a ring that detaches
from the thing it rings is worse than a ring that does not move.

**Measured at 1440, dark, a real pointer held on each point, counting the
pixels that change inside the first fully visible card's 320x192 box against
the same run's resting frame, with the 3px rim ring counted separately.** The
card's box is (17, 156.55), its studio logo's centre (264, 191) and its first
avatar's centre (39, 304), which are the review's own coordinates and were
confirmed from the live hit rects before each run.

| pointer on | before | after | the theme, same points |
|---|---|---|---|
| the card body | 1066, **1022 in the rim** | 1066, **1022 in the rim** | 4522, 1378 in the rim |
| the studio logo | **0, 0 in the rim** | **2370, 1022 in the rim** | 3064, 1356 in the rim |
| a performer avatar | **0, 0 in the rim** | **2199, 1022 in the rim** | 26034, 1980 in the rim |

The number that answers the finding is the middle column's 1022, three times:
the rim ring changes by exactly as much when the pointer is on a sub-link as
when it is on the card body, which is what the theme does and what the owned
page did not do at all. The remaining 1348 and 1177 pixels are the sub-links'
own states.

Re-measured on the final build after findings 3 and 5 landed: 1022 in the rim
on all three, 2575 / 2221 / 1271 total. The totals move a little between loads
because the row's head card is a fresh `sortby=date` query each time; the rim
count does not.

`shots/f1-studio.png` and `shots/f1-face.png`: the same card at 2x, four frames
each, before at rest, before hovered, after at rest, after hovered. The first
two frames of each sheet are the finding: they are the same picture.

---

## Finding 3: one drag handler, moving the theme's distance

Commit `9c59984`. This is the only finding that touches `refract.js`.

`initSlickDragToScroll` selects `.slick-list`, and `.refract-front-list` IS a
`.slick-list`: the owned home page wears Stash's own carousel class names on
purpose, so that the arrows, the hidden dots and the progress bar are the
theme's own rules rather than copies of them. Every handler written against
`.slick-list` therefore lands on it, and this one did. Two handlers ran on one
gesture and the row moved a page plus a card.

**The gate is the list, not the body class**, and that is a decision rather
than a detail. A front page of nine rows or more draws its first rows on a
canvas and hands the rest back to Stash, so Stash's own carousels are in the
same document as the owned rows; `body.refract-owned-front` would take the
theme's drag off those too, and they still want it. The selector is now
`.slick-list:not([data-refract-drag]):not(.refract-front-list)`.

The bundle's own half is two changes:

- **One page per gesture, from where the drag began**, which is what the
  arrows, the wheel and the theme's own carousel all move. It settled on the
  nearest card boundary before, which is why the two handlers together produced
  a page plus a card.
- **The theme's 24px click threshold**, replacing a 6px one. Below it nothing
  moves and the card opens, which is what Stash does; at or above it the row
  moves and the click that follows is swallowed. A gesture past 24px in either
  axis counts, as it does in `refract.js`, so a vertical mouse drag is not a
  click on either build.

**Measured at 1440, 968 and 390, dark, a real pointer pressed on row 0 and
released after the moves.** Cards advanced are read from the row's own offset
over its pitch on the owned page, and from `.slick-slide.slick-active`'s
`data-index` against a resting run on the theme's. Every run asserts which
handler owns each list: `own` on all three owned lists after, `1` (the theme's)
before.

| gesture | before | after | the theme |
|---|---|---|---|
| plain click, 1440 | opens `/scenes/199123` | opens `/scenes/199123` | opens `/scenes/199123` |
| 20px drag, 1440 | **nothing moves, and no navigation** | **opens `/scenes/199123`** | opens `/scenes/199123` |
| 30px drag, 1440 | 3 | 3 | 3 |
| 60px drag, 1440 | 3 | 3 | not run |
| 200px drag, 1440 | **4** | **3** | 3 |
| 360px drag, 1440 | **4** | **3** | 3 |
| 360px rightward, 1440 | **4 back** | **3 back** | 3 back |
| 360px drag, 968 | **3** | **2** | 2 |
| 320px drag, 390 | **2** | **1** | 1 |
| 150px drag, 390 | 1 | 1 | 1 |

0 uncaught errors on the home page in all thirty runs. The two errors a run
reports after a click are on the scene page it landed on, both
`data.data.findScene.performers is not iterable` from
`stashUserscriptLibrary`, and they are identical on both builds and on the
theme.

**How the `refract.js` half was measured without deploying it.** The theme's
deploy directory belongs to the overseer. The shipped selector's effect is that
the owned lists never get `data-refract-drag` from the theme, so the equivalent
is produced through the theme's OWN marker: a prescript gives every
`.refract-front-list` `data-refract-drag="own"` as it appears, and the theme's
`:not([data-refract-drag])` then skips it. Every run prints the attribute on
every list, so a run where the theme's poll got there first cannot be mistaken
for a fix that worked, and the first attempt WAS such a run: the marker
observed `document.documentElement`, which does not exist at document-start, so
the observer threw and the theme won every race. It observes `document` now.
The shipped selector itself was also read back off the live document
(`.slick-list:not([data-refract-drag]):not(.refract-front-list)` selects the
theme's lists and none of the owned ones).

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both exit 0,
before this commit and every other one in this lane.

---

## Finding 5: the log says what happened, on the row it happened to

Commit `4b53877`.

Three faults in one log, and the first two are the ones the review named.

- **The row index was mount order.** On an eleven-row page the rows first
  render in the order 1, 3, 5, 7, 9, 0, 2, 4, 6, 10, so a reader matching
  `row 7` in the log to the eighth row on screen was matching the wrong row.
  It is now the index in `ui.frontPageContent`, which is what the page looks
  like.
- **`drawing on the canvas` was written when the gate stopped refusing**, which
  is not the same event as a canvas existing: the render that follows can still
  decide otherwise, and on the eleven-row page it did. It is now written by the
  renderer, after it has a context and a canvas in the document.
- **A row that fell back said so twice**, once from the renderer and once from
  the gate poll. The poll is now the only reader of "what did this row decide".

And one thing the review did not ask for but the same rule requires: the
reasons that are the page RESOLVING rather than an answer, the page not mounted
yet, a query in flight, a row with no children yet, the row order still being
fetched, are no longer logged at all. 6.22 rule 2 wants resolving told apart
from absent and failed; the log's half of that is to report the two that are
answers, because a reader looking for the line that says what happened should
not have to filter four "not yet" lines per row first. The strings are
constants exported from the module that produces them, so a log that matched on
the words cannot go quiet the day the words change.

**Eleven rows, 1440x1520, three loads, the full `[refract-front]` log beside
that load's DOM.**

| | before | after |
|---|---|---|
| lines about a row, for 11 rows | **20** | **11** |
| lines contradicted by the document | **4** | **0** |
| rows with more than one line | **4** | **0** |
| rows with no line at all | 0 | 0 |
| indices in document order | **no** | **yes** |

Before, verbatim, one load: `row 6: this row could not take a WebGL context`
three times and then `row 6: drawing on the canvas`; `row 10: this row could
not take a WebGL context` twice, then `row 10: past the page limit of 8 canvas
rows`, then `row 10: drawing on the canvas` on a row with no canvas and 75 DOM
cards; and five `still loading` lines that say nothing at all.

After, the whole of it, on all three loads: `row 0` through `row 7` each say
`drawing on the canvas` once, `row 8`, `row 9` and `row 10` each say `past the
page limit of 8 canvas rows` once. Cross-checked line by line against the
document: every row that says it drew has exactly one canvas, every row that
says it did not has none, **zero mismatches on all three loads**.

---

## The regression sweep, on the final build

**The three-row page at five widths, dark:** three canvases and no horizontal
overflow at every one.

| width | nodes | canvases | hits | sub-links | favourites | row heights | overflow | errors |
|---|---|---|---|---|---|---|---|---|
| 1440 | 442 | 3 | 24 | 17 | 16 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 968 | 432 | 3 | 20 | 13 | 14 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 807 | 428 | 3 | 18 | 13 | 12 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 600 | 421 | 3 | 15 | 11 | 10 | 263.19 / 490.19 / 490.19 | 0 | 0 |
| 390 | 421 | 3 | 15 | 11 | 10 | 263.19 / 490.19 / 490.19 | 0 | 0 |

Hits and row heights are the review's own numbers at every width.

**Modes.** Light falls back cleanly: 0 canvases, 270 DOM cards,
`refract-owned-front` never applied, `falling back to the theme front page:
light mode` logged, 0 errors. Lite draws, signature `tRl-s-...`, 442 nodes, 3
canvases. Reduced motion draws, `tR--s-...`, unchanged. Reduced transparency
draws, unchanged. Every one of them reports `budget: 8, foreign: 0`.

**Both switches at once.** `refract.ff3Front` and `refract.webglSceneGrid`
locked on together: home reads 3 canvases, 24 hits, 442 nodes, `budget: 8,
foreign: 0`, 0 errors. The scene grid's canvas is on `/scenes` and not on the
home document, so it does not spend home's budget; the injected-canvas run
above is what shows the counting working.

**Five route round trips** out to `/scenes` and back: **468 nodes on every
return**, 3 canvases and 3 strips on every return, 24 hits, 0 DOM cards, **0
orphaned `.refract-front-hit` and 0 orphaned canvases**, history stable, 0
errors.

**Writes.** Nothing reached the server: 52 `refract.*` keys after the last run,
none of them a preview key, `frontPageContent` still three entries,
`ratingSystemOptions` unchanged.

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before every commit. `tsc --noEmit` and `vite build` clean in `pages-front`
before every commit, dist committed with its source. Nothing under `grid/`,
`pages/` or `css/` was touched, and `pages-front/dist/refract-front.css` is
unchanged.

## For the overseer

1. **Findings 2 and 6 are grid-fixes-4's**, in `grid/src/plate.ts`, and this
   lane deliberately left them alone.
2. **`pages-front/dist` will conflict on merge**, because `entity-pages` has
   rebuilt it since 72a6c4a and `grid/src/plate.ts` moved in 21c4958. Rebuild
   `pages-front` after the merge rather than resolving the dist text.
3. **A row handed back for a look reason now spends its budget index.** On a
   page of nine rows or more where one of the first eight is a classic-card
   row or carries an unsupported criterion, the page will draw seven canvases
   rather than eight. That is deliberate: promoting the ninth row would make
   the answer depend on when a row's kind became known, which is the fault
   this fixed. It is deterministic and the read-out says so.
4. **Round 2's diagnostic rename had a word boundary in it** and so left
   `__refractFrontGates` to be overwritten by the theme's copy. Any lane
   reusing that rig should rename without the boundary, as this one does.
   Worth a line in the lane template's two-dev-plugin section.
5. **The eleven-row page is still an injected configuration.** The server's
   list has three entries and nothing was written, in this lane or any other.
6. **`prefers-reduced-transparency` and the 26px avatar** are unchanged and
   still where round 2 and round 3 left them: documented decisions, not this
   lane's.
