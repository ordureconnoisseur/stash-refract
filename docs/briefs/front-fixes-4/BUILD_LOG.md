# front-fixes-4 build log

The round-4 home-page review's findings 2 and 3. Finding 1, the eight PixiJS
warnings, is in the shared `grid/src` plate and belongs to grid-fixes-5 this
round, so nothing here touches `grid/`.

Branch `front-fixes-4`, worktree
`C:\Users\ethork\Projects\stash-refract-frontfix4`, based on `entity-pages` at
d97cd00. Review: `docs/briefs/review4-front/REVIEW.md`. Round 3's fix lane,
whose rig this reuses: `docs/briefs/front-fixes-3/BUILD_LOG.md`.

| finding | commit | what it was |
|---|---|---|
| 2, six of the eight row kinds get no line, and one of them spends a canvas slot | `dc6a0b3` | the kind was read from the cards, so it was not known until the row's query landed, and the budget was spent by document index alone |
| 3, a backward gesture from a row's resting position moves three cards | `1d36e43` | the row wrapped by a whole page where slick wraps to its last aligned slide |
| 2, follow-up: the empty-row line contradicted itself | `26d85f6` | every fallback line was prefixed "Stash's carousel", including the row Stash draws no carousel for |
| 2, follow-up: the ordering cap was too short | `4c35c28` | five seconds was under the spread on a page carrying another WebGL context |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, the REAL database,
  read only. Dark, not lite. The user's live card configuration off the body,
  unchanged all round; card signature
  `tR--s-------------|t|rating,age,o,scenes`.
- **The theme's deploy directory was never written to.** One dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-zz-ff4-dev\`, carrying only this
  lane's `pages-front` bundle. The theme ships this bundle from 1.25.0, so two
  copies of the component are on the page; the id sorts after `refract` and
  Stash loads plugins in descending id order, so this copy registers first.
  The setting key and the diagnostic globals are rewritten in the dev copy:
  `refract.ownFrontPage` becomes `refract.ff4Front`, `__refractFront` becomes
  `__refractFf4`, and the pattern carries NO word boundary, so
  `__refractFrontGates` becomes `__refractFf4Gates` as well. That is
  front-fixes-3's note 4 and it is load bearing: a run read back both
  `__refractFf4Gates` and `__refractFrontGates` as functions, which is the
  proof that the two copies are telling themselves apart.
- Every seed locks BOTH keys on `Storage.prototype`, `refract.ff4Front` on and
  `refract.ownFrontPage` off, so the theme's copy stands down rather than
  being left to a default. No prescript drops a registration.
- No CSS rule was added, changed or deleted, so no CSS dev plugin was needed.
  `pages-front/dist/refract-front.css` is byte-identical to the theme's.
- Probe port **9255**, `PROBE_LANE=front-fixes-4`, a private copy of `probe.js`
  and `stamped.sh` in this session's scratchpad. The write guard on every run.
  `PROBE_DRAG`, `PROBE_ACTIONS`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_CLICKS`
  and `PROBE_MEDIA` from the shared probe did every input in this log; nothing
  was added to the harness.
- After the last run the server's `configuration { ui }` holds 52 `refract.*`
  keys, **none** of them an `own*`, `webgl*` or `ff4*` preview key,
  `frontPageContent` still has its three entries, `ratingSystemOptions` is
  still `{starPrecision: tenth, type: stars}`. Nothing was written.

### Two rig notes

**A new dev plugin folder is invisible until Stash rescans.** The first run of
this lane read 0 canvases, 0 row lines and every row at the theme's height,
which looks exactly like a bundle that registered and then stood down. It was
a plugin Stash had never heard of: the folder was created after the server
started. `mutation { reloadPlugins }` over the proxy fixes it, and it writes
nothing to the database. Worth doing before the first measurement of any lane
that creates its dev plugin fresh.

**The eleven-row and mixed-kind pages are an injected configuration**, the
same read-only rewrite of the configuration response rounds 1 to 4 used. The
server's list still has three entries. Four shapes were used here:

| prescript | rows | what it adds after the user's three |
|---|---|---|
| `modes-9.js` | 9 | Studios, Tags, Galleries, Images, Groups, Movies |
| `modes-10markers.js` | 10 | the six above plus Scene markers |
| `modes-11.js` | 11 | eight more scene and performer rows |
| `modes-11studio.js` | 11 | Studios at index 3, then seven scene and performer rows |

---

## Finding 2: every row says what it did, and a kind we do not draw costs no canvas

Commits `dc6a0b3`, `26d85f6` and `4c35c28`.

### What it was

Three faults with one cause.

**The kind was read from the cards.** `readRowKind` looked at the row's first
child element, so a Studios row could not be told from a row whose query had
not landed: both read as "no kind yet", which the log correctly treats as the
page resolving and says nothing about. A Studios, Tags, Galleries, Images,
Groups, Movies or Scene markers row therefore produced no line at all, ever.

**The budget was spent by document index alone.** Front-fixes-3 made the
canvas budget a row's index in `ui.frontPageContent`, which is what made the
page deterministic. But an index is spent whether or not the row could ever
have used it, so an eleven-row page with a Studios row at index 3 drew seven
canvases where the same page without it drew eight, and the only place a user
could find that out was a line the log did not write.

**The lines were not in document order.** Round 3 fixed the indices; the
sequence was still whatever order the answers arrived in, because a row that
hands back answers on its first render and a row that draws answers after
Pixi has a context. Measured on the base build: the three-row page printed
`1, 2, 0` and the eleven-row page `1, 5, 7, 9, 0, 4, 6, 2, 8, 10`.

### The fix

1. **A row's kind comes from the url Stash built for it.** It is there on the
   row's first render and it does not change, so a row of a kind this page has
   no cards for answers at once and answers the same way on every load. The
   two vocabularies are normalised in one place, in `settings.ts`, because
   they do not agree on their own: the marker row's url is `/scenes/markers`
   against the mode `SCENE_MARKERS`, and the group row's url is `/groups`
   against a mode that is `MOVIES` on any configuration written before Stash
   renamed them. Both were mismatches in the budget's order claim as well, so
   a markers row matched no entry in the content list and sorted past the end
   of the page.
2. **The budget is spent by index among the rows whose kind can take one.**
   The kinds are in `ui.frontPageContent` before any row has rendered, so this
   costs the determinism nothing. A `SavedFilter` entry still spends a slot,
   because its entry carries an id and no mode: a budget that moved when a
   row's kind became known is the fault front-fixes-3 removed.
3. **A row whose filter matched nothing says so.** Stash renders no row at all
   for a count of zero, so the page is a row shorter than the configuration
   and this line is the only place that says which entry went. Not
   hypothetical: it was met for real when the disk under this Stash filled
   mid-sweep and the first row's query came back empty.
4. **The lines wait for the rows above them.** The page knows how many rows
   its configuration has, so the release is completeness: the whole page
   prints in one ordered run the moment the last row speaks. A twelve second
   cap covers the row that never speaks at all, which is a saved filter whose
   own query fails and whose `FilteredRecommendationRow` therefore never
   exists.
5. **Each line says what the row did before it says why.** `Stash's carousel,
   past the page limit of 8 canvas rows` rather than the reason alone. The
   empty row is the exception, because Stash draws no carousel for it either.

### The eleven-row page with a Studios row at index 3

1440x1520, dark, three cold loads on each build.

| | before | after |
|---|---|---|
| canvases drawn | **7**, on rows 0, 1, 2, 4, 5, 6, 7 | **8**, on rows 0, 1, 2, 4, 5, 6, 7, 8 |
| rows that fell back | 3, 8, 9, 10 | 3, 9, 10 |
| lines in the log, for 11 rows | **10** | **11** |
| the missing line | row 3's | none |
| lines in document order | **no** (1, 5, 7, 9, 0, 4, 6, 2, 8, 10) | **yes** |
| `drawableRows` in the read-out | not reported | 10 of 11 |
| distinct outcomes over 3 loads | 1 | 1 |
| hit anchors | 64 | 64 |
| uncaught errors | 0 | 0 |

The whole log after, on all three loads:

```
row 0: drawing on the canvas
row 1: drawing on the canvas
row 2: drawing on the canvas
row 3: Stash's carousel, studio rows are not drawn on the canvas
row 4: drawing on the canvas
row 5: drawing on the canvas
row 6: drawing on the canvas
row 7: drawing on the canvas
row 8: drawing on the canvas
row 9: Stash's carousel, past the page limit of 8 canvas rows
row 10: Stash's carousel, past the page limit of 8 canvas rows
```

### All eight row kinds

The nine-row page is the review's own: the user's three rows followed by one
each of Studios, Tags, Galleries, Images, Groups and Movies. Three cold loads,
identical.

| | before | after |
|---|---|---|
| lines, for 9 rows | **3** | **9** |
| kinds named | none | studio, tag, gallery, image, group, group |
| lines in document order | **no** (1, 2, 0) | **yes** |
| canvases | 3 | 3 |
| uncaught errors | 0 | 0 |

Movies and Groups are one row kind under two modes, so both say `group rows`.
The eighth kind, scene markers, is not on that page: the ten-row variant adds
it and reads **3 lines before, 10 after**, the tenth being
`row 9: Stash's carousel, scene marker rows are not drawn on the canvas`. That
kind was also the one the order claim could not match at all, because
`/scenes/markers` and `SCENE_MARKERS` are not the same string.

### The three-row page is unchanged

Base build and candidate build alternating through the same dev plugin, two
loads each, in the same five minutes:

| | base | candidate |
|---|---|---|
| document nodes | 447, 447 | 447, 447 |
| canvases | 3 | 3 |
| hit anchors | 24 | 24 |
| favourite buttons | 16 | 16 |
| strips | 3 | 3 |
| DOM cards | 0 | 0 |
| row heights | 282.80 / 509.80 / 509.80 | 282.80 / 509.80 / 509.80 |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` | the same |
| horizontal overflow | 0 | 0 |
| uncaught errors | 0 | 0 |
| log | 3 lines, order 1, 2, 0 | 3 lines, order 0, 1, 2 |

447 rather than the review's 441 is the box: other lanes' dev plugins inject
into the same document. The invariant is the two builds measured back to back
through the same dev plugin, which is what this table is.

### The ordering cap, and why it is twelve seconds

Completeness is the release and the cap is only reached by a page that is
broken, but the cap still has to clear the spread between the two kinds of
answer, and that spread is not a constant. Measured on this box, first row
line to last: about **1.1s** on the eleven-row page, about **3.8s** on the
nine-row page, and about **8s** on an eleven-row page with two other WebGL
contexts already on the document, which is a page carrying the performer grid
as well. At five seconds the last of those printed the handed-back rows before
the drawn ones, with every index right and the order wrong. Twelve seconds
answers "this row is never coming" rather than "this row is slow"; a page
slower than that loses the ordering for the row it is slow about and keeps
every index, which is what this log guaranteed before it guaranteed order.

Eight configurations after the change, four page shapes with and without two
foreign canvases, **every one of them one line per row in document order, no
duplicate lines, no row with no line, no mismatch against the document, no
empty row, 0 errors**:

| page | foreign canvases | rows | canvases | lines | order |
|---|---|---|---|---|---|
| nine, mixed kinds | 0 | 9 | 3 | 9 | document |
| nine, mixed kinds | 2 | 9 | 3 | 9 | document |
| ten, with markers | 0 | 10 | 3 | 10 | document |
| ten, with markers | 2 | 10 | 3 | 10 | document |
| eleven | 0 | 11 | 8 | 11 | document |
| eleven | 2 | 11 | 6 | 11 | document |
| eleven, Studios at 3 | 0 | 11 | 8 | 11 | document |
| eleven, Studios at 3 | 2 | 11 | 6 | 11 | document |

The foreign-canvas rows are also the budget still counting what is already on
the document: `{budget: 6, share: 8, foreign: 2}`, and with a Studios row at
index 3 the six canvases land on rows 0, 1, 2, 4, 5 and 6 rather than 0 to 5.

---

## Finding 3: the row wraps where the theme's carousel wraps

Commit `1d36e43`.

### What it was

From a row's first position the two builds wrapped differently, and it is the
end a user meets first because every freshly loaded row sits there. The owned
row went back a whole page; the theme's went back one card.

The theme's answer is not "one card", it is slick's own `slideHandler`: a
backward gesture from before the first slide lands on
`slideCount - (slideCount % slidesToScroll)` when the row does not divide
evenly and on `slideCount - slidesToScroll` when it does. With 25 scenes and a
step of 3 that is slide 24, which reads as one card back; with 24 scenes it
would be slide 21, which reads as a page. So the rule is copied rather than
the number, and the forward end gets the same rule: from the last page a
forward gesture lands on the first slide rather than three slides past the end
of the row.

Only the wrap changes. A gesture that does not cross an end still moves one
page, which is what the arrows, the wheel and the drag all moved before.

### Measured

1440, 968 and 390, dark, a real pointer for the drags and a real click on
`.slick-prev` / `.slick-next` for the arrows, on both builds. The head card is
read from the row's own offset over its pitch on the owned page and from
`.slick-slide`'s `data-index` on the theme's, and the two agree on the card id
in every row of this table.

| gesture | width | before | after | the theme |
|---|---|---|---|---|
| drag rightward 360 | 1440 | **index 22**, 3 back | **index 24**, 1 back | index 24 |
| previous arrow | 1440 | **index 22** | **index 24** | index 24 |
| drag rightward 360 | 968 | **index 23**, 2 back | **index 24**, 1 back | index 24 |
| previous arrow | 968 | **index 23** | **index 24** | index 24 |
| drag rightward 320 | 390 | index 24 | index 24 | index 24 |
| previous arrow | 390 | index 24 | index 24 | index 24 |
| drag leftward 360 | 1440 | index 3 | index 3 | index 3 |
| next arrow | 1440 | index 3 | index 3 | index 3 |
| drag leftward 360 | 968 | index 2 | index 2 | index 2 |
| next arrow | 968 | index 2 | index 2 | index 2 |
| drag leftward 320 | 390 | index 1 | index 1 | index 1 |
| next arrow | 390 | index 1 | index 1 | index 1 |

Forward from a row at rest is three cards at 1440, two at 968 and one at 390
on both builds, before and after.

The other end of the row, and the two round trips, at 1440:

| sequence | before | after | the theme |
|---|---|---|---|
| previous then next | index 0 | index 0 | index 0 |
| next then previous | index 0 | index 0 | index 0 |
| next three times, then previous | index 6 | index 6 | index 6 |
| previous twice | **index 19** | **index 21** | index 21 |
| next nine times | **index 2** | **index 0** | index 0 |

The last two rows are the forward end and the second step past the backward
end, which the review did not reach and which were wrong for the same reason.

**The keyboard takes the same path**, because the arrow keys and the arrow
buttons both call `advance`. Twenty-four real Tab presses put focus on a
`.refract-front-hit` in row 0; from there:

| key | before | after |
|---|---|---|
| ArrowLeft | **index 22** | **index 24** |
| ArrowRight | index 3 | index 3 |

`shots/f3-prev.png`: row 0 after one click of the previous arrow, three
frames, base above, the candidate in the middle, the theme below. The top
frame is the finding: it starts three cards earlier than the other two, which
are the same picture.

**The click threshold is untouched.** Real input at (400, 250) on both builds:

| gesture | owned | theme |
|---|---|---|
| plain click | opens `/scenes/199126` | opens `/scenes/199126` |
| 20px drag | opens `/scenes/199126` | opens `/scenes/199126` |
| 30px drag | 3 cards, no navigation | 3 cards, no navigation |
| 60px drag | 3 cards | 3 cards |
| 200px drag | 3 cards | 3 cards |

---

## The regression sweep, on the final build

**Fifteen cold loads of the eleven-row page at 1440x1520: identical, all
fifteen.** 11 rows, 8 canvases on rows 0 to 7, fallbacks 8, 9 and 10, **0
empty rows**, 64 hit anchors, 11 log lines in document order, 0 duplicate
lines, 0 mismatches against the document, `{budget: 8, share: 8, foreign: 0,
contentRows: 11, drawableRows: 11}`, 0 uncaught errors. One distinct
signature over fifteen loads.

**The three-row page at five widths, dark:** three canvases, three log lines
in document order and no horizontal overflow at every one.

| width | nodes | canvases | hits | favourites | strips | row heights | overflow | errors |
|---|---|---|---|---|---|---|---|---|
| 1440 | 447 | 3 | 24 | 16 | 3 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 968 | 437 | 3 | 20 | 14 | 3 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 807 | 433 | 3 | 18 | 12 | 3 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 600 | 426 | 3 | 15 | 10 | 3 | 263.19 / 490.19 / 490.19 | 0 | 0 |
| 390 | 426 | 3 | 15 | 10 | 3 | 263.19 / 490.19 / 490.19 | 0 | 0 |

Hits and row heights are the review's own numbers at every width; the node
counts run six above the review's, uniformly, which is the box.

**Modes.** Light falls back cleanly: 0 canvases, 270 DOM cards,
`refract-owned-front` never applied, no row lines because no row is ours, 0
errors. Lite draws, signature `tRl-s-...`, 447 nodes, 3 canvases, 3 lines.
Reduced motion draws, `tR--s-...`, unchanged. Reduced transparency draws,
unchanged. All of them report `budget: 8, foreign: 0`.

**Route lifetime, client-side.** Three real navigations out through the navbar
(`/scenes`, `/performers`, `/scenes`) and `history.back()` each time: **4
mounts, 12 row lines, exactly 3 per mount and each mount in document order**,
487 nodes, 3 canvases, 24 hits, 3 strips, **0 orphaned `.refract-front-hit`
and 0 orphaned canvases**, 0 errors. The log sequencer resets with the page,
so a return trip starts at row 0 again rather than printing the second visit's
lines out of turn.

**The mixed page.** Eleven rows with a Studios row at index 3, so eight owned
canvas rows and three of Stash's own carousels in one document: **8 owned
lists, 0 of them marked `data-refract-drag`, 3 theme lists, all 3 marked**, 8
canvases, 11 log lines, 0 errors. Front-fixes-3's selector still holds.

**Writes.** Nothing reached the server: 52 `refract.*` keys after the last
run, none of them a preview key, `frontPageContent` still three entries,
`ratingSystemOptions` unchanged.

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before every commit. `tsc --noEmit` and `vite build` clean in `pages-front`
before every commit, dist committed with its source. Nothing under `grid/`,
`pages/`, `css/` or `refract.js` was touched: this lane changed no shared code
at all, and `pages-front/dist/refract-front.css` is unchanged.

## For the overseer

1. **Finding 1 is grid-fixes-5's**, the eight `PixiJS Warning: ImageSource`
   lines per mount, in the shared plate. This lane deliberately left it alone
   and still counts eight of them on every run.
2. **The C: drive filled to zero bytes mid-lane**, and the first symptom was a
   measurement, not an error: a width sweep read row 0 as "nothing matched" on
   three of five widths while 807 was fine. The cause was **4,825 leftover
   `refract-probe-<pid>` Chrome profiles in `%TEMP%`, about 60 MB each**, left
   by every lane's harness across the whole campaign. Removing the ones whose
   pid is dead and whose mtime is over an hour old recovered **305 GB**; 325
   recent or live ones were left alone. `probe.js` does not clean up after
   itself and this will happen again. Worth a line in the lane template, or a
   sweep in the probe.
3. **A new dev plugin needs `mutation { reloadPlugins }`** before the first
   run, or the lane measures the theme and cannot tell. See the rig note.
4. **The empty-row line is new vocabulary**: `nothing matched, so Stash draws
   no row here`. It fires when Stash's own `FilteredRecommendationRow` would
   return null, so the log now has one line per CONFIGURED row rather than per
   rendered row, and on a page with an empty filter the line count is one
   higher than the row count. That is deliberate and it is the only way a user
   learns which entry vanished.
5. **A saved filter over a kind we do not draw still spends a canvas slot.**
   Its configuration entry carries an id and no mode, so the kind is knowable
   only after the row has rendered, and promoting a row on that basis is the
   time dependence front-fixes-3 removed. It says so on its own line. The
   read-out reports `drawableRows` beside `contentRows` so the difference is
   visible without counting.
6. **The wrap fix changed the forward end as well as the backward one.** The
   review only measured the backward end; the forward end was wrong in the
   same way and by the same amount, and both are now slick's own rule. Nine
   forward arrow clicks used to land on index 2 and now land on index 0, like
   the theme's.
