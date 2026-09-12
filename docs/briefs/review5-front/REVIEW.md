# Owned home page: review, round 5, the release gate

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`. `refract.js` sha256 begins
`1dfcb951511c`; `DEPLOYED_FROM.txt` ends `FULL TREE  e95e56f  entity-pages
(overseer, v1.25.0 candidate, inventory complete, defaults on)  2026-09-12
10:33`. `refract.js`, `refract.yml`, `pages-front/dist/refract-front.js` and
`pages-front/dist/refract-front.css` in the deploy directory are byte-identical
to `entity-pages` at e95e56f with `\r` stripped from both sides, so the
deployed build is the tree. Served through the auth proxy on :9998 against the
user's own database. Switch `refract.ownFrontPage`, body class
`refract-owned-front`, route `/`.

**The switch is now on by default and my primary runs carry no seed**:
`pre-errs.js`, `pre-logs.js`, `pre-guard.js` and `pre-clear.js` only, so every
number below headed "canvas" is what a stranger's browser does with an unset
key. `pre-ownFrontPage-off.js` is the theme comparison and
`pre-ownFrontPage-on.js` proves an explicit "1" behaves like unset. Probe port
9242, `PROBE_LANE=review5-front`, a copy of the shared `tools/measure/probe.js`
and `stamped.sh` with 9223 changed to 9242 and `tools/measure/entity/` copied
beside them (`stamped.sh` reads `entity/pre-light.js` out of its own directory,
so a light run fails three attempts without it).

Round 4: `docs/briefs/review4-front/REVIEW.md`. Build logs verified item by
item: `docs/briefs/front-fixes-4/BUILD_LOG.md`,
`docs/briefs/front-inventory/BUILD_LOG.md`,
`docs/briefs/front-adopt/BUILD_LOG.md`, `docs/briefs/front-back/BUILD_LOG.md`.

Nothing in the repo changed except this file, nothing was deployed, no plugin
was installed, and after the last run the server's `{ configuration { ui } }`
holds ten top-level keys and 52 under `refract`, **none of them an `own*` or
`webgl*` key**, `frontPageContent` still three entries
(`SCENES`, `PERFORMERS`, saved filter `12`) and `ratingSystemOptions` still
`{starPrecision: tenth, type: stars}`. Nothing reached the database. The only
operations the guard swallowed on an ordinary load were stash-tv's own
`ConfigurePlugin` and refract.js's own settings sync, two per load, plus the
two `performerUpdate` writes section 4 asked for. Only probe processes this run
spawned were killed, and `probe.js` swept its own profiles: zero
`refract-probe-*` directories are left in `%TEMP%`.

Three fixture prescripts are this lane's own and are read-only rewrites of the
Configuration response in the browser, the same technique rounds 1 to 4 used:
`pre-rows11.js` (eight more scene and performer rows), `pre-rows9.js` /
`pre-rows10.js` / `pre-rows11studio.js` (the other six row kinds, scene markers,
and Studios at index 3) and `pre-emptyscenes.js` (zeroes `FindScenes` so a
configured row matches nothing). The server's own list is untouched in all of
them. **One honest caveat about the fixture**: it rewrites the response through
a `clone().json()` round trip, which delays the configuration answer by enough
to lose a race the real page wins. On eleven-row runs the mount signature read
`|f|` (star precision "full") on 11 of 15 loads and `cfg.ascension` read false
on 12 of 15, while `starPrecision` at measure time was `tenth` on all fifteen.
On the real three-row page, six cold loads read `|t|` and `ascension: true`
every time. The rows poll `refreshConfig()` four times a second and rebake on a
changed signature, so the page self-corrects either way; the variation in the
fixture's tables below is the fixture's, not the build's, and is said so rather
than reported as a finding.

---

## 1. Verdict

**Safe to ship as the default on a desktop, and not yet on a phone.** At 1440
the owned page is better than the 1.24 page on almost every axis a stranger can
test: everything the theme's scene card offers is reachable at the same pixels
(the studio link, the avatars and their popup, the tag pill and its 35-chip
popover with identical hrefs, the Advanced Rating heart at 285, 7, 28 by 28 on
both, the hover preview playing the same seven of ten scenes, the scrubber
answering `t=1120.1` on both to the millisecond), the performer card carries its
back, its flip control, its favourite and Ascension's badge on a card that is
now 420.41 tall on both builds, ninety-two elements have accessible names and
none is empty, the first row is on screen at 609ms against the theme's 746ms,
and the page holds 758 nodes and 2.8ms frames against 27,992 nodes and 83ms.
Below 600px it is a step backwards: the theme takes the performer card to
224 by 338.09 and the canvas keeps 280 by 420.41, so every performer row on a
phone is **84px taller, 21 per cent, and shows a sliver of the next card where
the theme showed two thirds of it**. What would embarrass the author first is
that phone row; then that the switch's own help text is the only one of the
three canvas switches that does not say it stands down in light mode, so a
light-mode user reads "on" and sees the 1.24 page with nothing in the panel
saying why; then that Ascension's rank badge lands 5.7 to 6.6px from where the
theme's card puts it on about three in ten badged cards.

---

## 2. Re-verification: round 4's findings and every inventory item

My numbers, by each source's own steps. Round-4 numbering is `R4.n`; the build
lanes' items are named. My own number for anything still open is beside it.

### Round 4's three new findings

| R4 | Subject | State | What I measured |
|---|---|---|---|
| R4.1 | Eight `PixiJS Warning: ImageSource` lines on every mount | **Closed** | **Zero** on every run in this report: six cold loads of the three-row page, fifteen of the eleven-row page, the nine-, ten- and eleven-row mixed-kind pages, five widths, lite, reduced motion, reduced transparency, both resize directions, five route round trips. `pre-logs.js` captures `console.warn` and filters on `/refract|grid|webgl|pixi/i`, so the string would have been recorded; the counter reads 0 in all of them. The mount log is now seven lines on a three-row page and not one of them is the library's. |
| R4.2 | Six of the eight row kinds get no line, and a Studios row silently spends a canvas slot | **Closed** (residual: my finding 3) | Nine rows, the user's three plus one each of Studios, Tags, Galleries, Images, Groups and Movies: **9 lines for 9 rows**, naming `studio`, `tag`, `gallery`, `image`, `group`, `group`, in document order, 3 canvases, 0 errors. Ten rows with Scene markers: **10 lines**, the tenth `row 9: Stash's carousel, scene marker rows are not drawn on the canvas`. Eleven rows with Studios at index 3: **8 canvases, on document rows 0, 1, 2, 4, 5, 6, 7 and 8**, so the Studios row costs no slot, **11 lines in document order**, `{budget: 8, share: 8, foreign: 0, contentRows: 11, drawableRows: 10}`. Every one of these is the fix lane's own number. |
| R4.3 | A backward gesture from a row's resting position moves three cards where the theme's moves one | **Closed** | Real pointer, press at (400, 250), release after the move, head card read from the item at x = 17 on the owned page and from `.slick-slide` at x = 12 on the theme. Rightward 360: **canvas head 199307, theme head 199307 at slide index 24**. Leftward 360: **199273 on both, index 3**. 20px: **both open `/scenes/199318`**. 30px: **both move three cards and neither navigates**. `data-refract-drag` reads null on all three owned lists and "1" on all three of the theme's, so the drag-ownership selector still holds. |

### Round 4's three carried items

| R4 | Subject | State | What I measured |
|---|---|---|---|
| F10 | Performer card 56px wider at 390 | **Still open, and it is now the default. My finding 1.** | The divergence begins between 600 and 480. 1440 / 968 / 807 / 600: canvas and theme both **280 by 420.41**. 480 and 390: canvas **280 by 420.41**, theme **224 by 338.09**. Row heights at 390: canvas 263.19 / 490.19 / 490.19 against the theme's 257.06 / **406.19 / 406.19**. |
| F11 | Scene row 6.13px taller | **Still open, documented** | 1440, 968 and 807: canvas 282.80 against the theme's 276.67; slick list 230 against 223.88. 600, 480 and 390: 263.19 against 257.06. The card itself is 320 by 192 against 320 by 191.95, so the 6.13 is in the strip, not the card. |
| F12 | `prefers-reduced-transparency` not read | **Still open** | Emulated: `__refractFrontGates().config.reducedTransparency` correctly reads **true**, and the mount signature is `tR--s-------------\|t\|rating,age,o,scenes`, 3 canvases, 24 hits, 774 nodes, rows 282.80 / 509.80 / 509.80, 0 overflow, 0 errors. That is the plain dark run to the node, so the mode is read and the canvas cannot answer it. |

### front-inventory: the hover preview and the scrubber

| Item | State | What I measured |
|---|---|---|
| The hover preview video | **Confirmed** | A real pointer onto card 199318 at 1440: `active true, scene 199318, src /scene/199318/preview, drawn true, loaded true, attached true, paused false`, `time` advancing 1.47, 2.07, 2.78, 3.30 over one hover, `frameLum` 89.68 and 80.44 against a `coverLum` of 111.21, so a frame 21 to 31 grey levels off the cover is a video frame rather than a still. Off the card: **`active false, attached false, drawn false`**. **Zero `<video>` elements in the document throughout**, against the theme's 75. |
| The scrubber | **Confirmed, to the millisecond** | Pointer moved from the card down onto the strip at card-relative x 177: `scrubIndex 44, scrubDrawn 44, tiles 144, sheet true, markFrac 0.3125, rise 1, chin 0`. At card-relative x 53: index 23, `markFrac 0.1667`, `lastX 53`. Off the strip: `rise 0, chin 1`. Against the theme's own card at the identical pixels: the DOM marker's inline width is **"31.25%"** where the canvas reports **0.3125**, and the DOM timestamp reads **10:23** where the canvas reports `start 623.853`. **A real click on the strip opens `/scenes/199318?qsort=date&qfp=1&continue=true&t=1120.1` on BOTH builds**, the same string, which is Stash's own re-read of the pointer at `mousedown` reproduced including the 81-sprite transient the marker shows. |

### front-adopt: the four things the hit layer carries

| Item | State | What I measured |
|---|---|---|
| The hit layer paints above the canvas | **Confirmed** | `.refract-front-list`'s children are `[canvas.refract-front-canvas, div.refract-front-hits]`, in that order, on every row, so the hit layer is the later sibling. The consequence is what matters and it is visible: with a real pointer on card 199318 the Advanced Rating heart computes `opacity: 1` and **is in the photograph** (`shots/unset-card-hover.png` beside `shots/off-card-hover.png`), where before the fix it was in the document at opacity 1 and absent from the picture. |
| Advanced Rating's heart | **Confirmed** | All eight scene cards in row 0 carry `button.adv-favourite-btn.adv-favourite-card-btn` with the card's own `data-scene-id`, box **285, 7, 28 by 28** in the card, **identical on both builds on all eight**, `opacity: 0` at rest and `1` with a real pointer on the card, `title` "Mark as favourite", and `.scene-card:hover` true under the pointer on both. |
| Ascension's rank badge | **Confirmed, with my finding 4 on its y** | Ten performers badged on both builds across four runs: font `11.2px/700`, height 11.20, width identical to the hundredth on all ten, x within 0.02px, `xFromRight` 8.70 against 8.69, and the `title` (`Battle Rank #7 of 492 performers (Ascended Score: 10.78) (Rating: 98/100)`) identical on all ten. Card height **420.41 on both builds on all seventy badged cards measured**, which closes front-adopt's 419.00. Badge y agrees at **354.20 on seven of the ten**; see finding 4 for the other three. |
| The tag popover | **Confirmed, byte for byte** | Real pointer on the pill of card 199318: canvas portal `.refract-tag-popup-portal--show`, box **[329.63, 57.73, 280, 237]**, background `rgba(12, 12, 14, 0.96)`, **35 chips**; theme **[329.67, 58.22, 280, 237]**, same background, 35 chips, **same hrefs in the same order** (`/tags/199 69`, `/tags/67 Anal`, `/tags/89 Anal Fingering`, `/tags/36 Athletic`, ...). 0.04px on x and 0.49px on y, which is the documented pill difference. At 390 both read **[8, 108.4, 280, 102]** with 15 chips, right edge 288 inside a 390 viewport. Closes on pointer-out on both. |
| The performer hover popup | **Confirmed, byte for byte** | Real pointer on the avatar: canvas `.refract-performer-name-tooltip-portal--card` at **[299.39, 74.44, 140, 211.19]**, theme **[299.39, 74.42, 140, 211.19]**, content `<img class="refract-perf-tip-img" src="/performer/1113/image" alt="" loading="lazy"><span class="refract-perf-tip-name">Ariel Demure</span>` **identical on both**. |

### front-back: the six items

| Item | State | What I measured |
|---|---|---|
| An unset switch reads as on | **Confirmed** | Key absent: `localStorage.getItem` returns **null**, `body.refract-owned-front` **true**, 3 strips, 3 canvases, 24 card rects, **0** of the theme's own DOM cards, 758 nodes, log `drawing the owned front page`. Key "1": identical in every one of those. Key "0": class false, 0 canvases, 0 hits, **75 scene cards and 195 performer cards**, 27,992 nodes, log `falling back to the theme front page: setting off`. Zero errors in all three. |
| The tag chips are built on the first crossing | **Confirmed** | `a[href^="/tags/"]` in the whole document at mount: **canvas 0, theme 2,406**. After two popovers have been opened: **canvas 70, theme 2,441**. The inline `.stash-tag-popup` inside each canvas badge holds 0 chips at rest and fills on the crossing. |
| The tag badge's accessible name | **Confirmed** | Read from Chrome's tree over all eight badges: `"Tags of Service Cums First: Part 1, 31."`, `"Tags of In Awe Of Its Size, 15."`, `"Tags of Room Service, 35."`, and so on, role `link`, focusable, `aria-haspopup="true"`. The counts match the theme's inline chip counts card for card (15, 35, 63, 89, 2, 56, 10). **The DOM badge has no `aria-label` and its accessible name is the bare count.** |
| The 98% card height, with the badge y now exact | **Confirmed** | The performer card is **280 by 420.41 on both builds**, on row 1's stable cards and on all seventy badged cards across four runs, at 1440, 968, 807 and 600. The canvas host's `.card-section` shim sits at **354.20**, which is where Ascension puts the badge on 49 of the theme's 56 badged cards. |
| The card back, with its control, turn, reduced motion and persistence | **Confirmed** | Control: `button.refract-front-flip`, accessible name and `title` "Flip card", `tabIndex` 0, house focus ring, **44 by 44 at card-local (235, 188.20)**; the theme's `.refract-card-flip-btn` is 27 by 40 and slides from x 279 at rest to **x 252 on hover**, so both end at x 279 and both centre on y 210.20, and the canvas band contains the theme's tab and meets the 44px floor. Click: **4 of 5 host children hidden, the card's own link and favourite gone, the flip control kept, 3 back media links appear** (`/scenes/58672`, `/scenes/58684`, `/scenes/58686`, 81 by 56 each at y 299, x 12 / 99 / 187, all `tabIndex` 0). Second click restores everything. The face against the theme's own back, best alignment searched over -3..3 on both axes: **dx 0, dy -1, mean absolute difference 5.39**; head 14.67, hero 9.12, ratings panel 4.32, media strip 9.76, footer 10.06, which is front-back's 6.37 and its per-band figures. The turn at default motion, eight captures across 144ms after the click: card width **280, 280, 280, 278, 272, 260, 247, 232**, then 280 at the back face by 1079ms, monotone. Under `prefers-reduced-motion: reduce` the band's mean luminance goes **158.62 to 50.63 on the first capture after the click and stays there**, and no intermediate width appears in any of five frames. Persistence: performer 704 turned, four `.slick-next` clicks virtualised it away (0 back links anywhere on the page), four `.slick-prev` clicks brought it back **still turned with the same three hrefs**. `shots/back2-canvas.png` is the finished face: name with gender glyph, GOLD chip, portrait, score banner 84, five category bars and "+3 MORE", the 3-up strip and the footer reading 222 scenes, 10 o-count, 34E-25-35, 168cm, 6 yrs. |
| The virtualise host leak | **Confirmed closed** | The same eight arrow clicks that found it: hosts **24, 24, 24** at rest, after four next and after four prev; nodes 800, 774, 800; 16 flip controls throughout; `.refract-front-backlink` 0 while the turned card is away and 3 when it returns; 0 uncaught errors and 0 `console.error` calls. Round 4's build grew 16 to 28 to 40. |

### The switch's own list

`not drawn yet:` printed **zero times** in every run in this report. The mount
log on a three-row page is seven lines: two registrations, `drawing the owned
front page`, the card signature, and one line per row.

---

## 3. New findings, ranked by how often a user meets them

### 3.1. Below 600px every performer row is 84px taller than the theme's, and shows a sliver of the next card where the theme showed two thirds of one. (design)

390 by 844 and 480 by 900, dark, no seed, both builds, cold.

- **What happened.** The theme's performer card narrows below Bootstrap's `sm`
  breakpoint and the canvas's does not.

  | width | canvas card | theme card | canvas row | theme row |
  |---|---|---|---|---|
  | 1440, 968, 807, 600 | 280 x 420.41 | 280 x 420.41 | 509.80 / 490.19 | 509.80 / 490.19 |
  | 480 | **280 x 420.41** | **224 x 338.09** | **490.19** | **406.19** |
  | 390 | **280 x 420.41** | **224 x 338.09** | **490.19** | **406.19** |

  84px of an 844px phone screen, per performer row, is a tenth of the viewport,
  and the user's own page has two performer rows. `shots/phone-unset.png`
  beside `shots/phone-off.png` is the picture: on the theme the second
  performer card is two thirds visible and the "fav" row heading sits clear of
  the bottom dock; on the canvas the second card is a 110px sliver and the
  heading is pushed down against the dock.
- **What should happen.** The canvas row takes the same narrow card the theme
  takes, at the same breakpoint. The scene card already does the right thing:
  it is 320 wide on both builds at every width measured, so this is one rule
  on one axis of one card, not a general phone problem.
- **Rule.** DESIGN_SYSTEM 10.3, "survives at the stacked or narrow width, not
  just the design width, and on phones coexists with the bottom dock rather
  than fighting it"; and the parity contract this surface is built on, which
  holds to a hundredth of a pixel at every other width.
- **Ranked first** because it is every phone load of the default home page, it
  is the one place where the switch takes something away rather than adding to
  it, and it is the difference between "the same page, faster" and "a different
  page". It was F10 and it was correctly recorded as a phone pass rather than a
  parity fix while the switch was opt-in; being the default changes what the
  row costs, not what it says.

### 3.2. The switch is the only one of the three canvas switches whose help text does not say it stands down in light mode. (build)

Settings, Interface, Refract, "Lists drawn in one piece".

- **What happened.** `refract.js` line 3443's help text reads: "Draw each row of
  the home page in one piece instead of a card at a time, so a long row scrolls
  smoothly. Scene and performer rows only; every other row stays exactly as it
  is. Takes effect the next time you open the home page." The two rows directly
  beneath it, Scene list and Performer list, both end "Falls back to the 1.24
  list on the Classic ... card and in light mode."
- **The page has three refusals and the text names none of them.** Measured,
  each with the switch unset and the console read:

  | condition | what the page does | what the log says |
  |---|---|---|
  | light mode | **0 canvases, 0 hit rects, `refract-owned-front` never applied**, the theme's 75 scene and 195 performer cards, 0 errors | `falling back to the theme front page: light mode` |
  | Classic scene card style | 2 canvases on rows 1 and 2, **row 0 handed back**, 75 DOM scene cards, 75 videos, 0 errors | `row 0: Stash's carousel, classic scene card style` |
  | Classic performer card layout | 1 canvas on row 0, **rows 1 and 2 handed back**, 195 DOM performer cards, 0 errors | `row 1: Stash's carousel, classic performer card layout` |

  All three behave correctly and all three say so on the console. Nothing says
  so in the panel, where the toggle reads on.
- **What should happen.** The sentence its two siblings already carry, adjusted
  for this surface's two card conditions: it falls back to the 1.24 home page in
  light mode, and a row falls back on the Classic card styles.
- **Rule.** 6.21, and P8: the theme may not claim knowledge it does not have,
  and a switch that reads on while the page is unchanged is the interface
  claiming something untrue. The three switches being inconsistent with each
  other is the second half.
- **Ranked second** because light mode shipped in 1.11.0 and is one of two
  modes, because the switch is now on for everybody rather than opted into by
  someone who read a preview note, and because it is one string in one file.

### 3.3. An empty row of a kind the page does not draw is reported as Stash's carousel, which Stash did not draw. (build)

1440 by 1520, dark, eleven rows with a Studios row at index 3, with
`FindStudios` answered read-only as count 0 so Stash renders no row for it.

- **What happened.** The document holds **10 rows**, the log holds **11 lines**,
  and line 3 reads `row 3: Stash's carousel, studio rows are not drawn on the
  canvas`. Stash drew no carousel there at all; the entry vanished.
- **The vocabulary exists and works.** With `FindScenes` answered as count 0 on
  the user's own three-row page, the log reads exactly what front-fixes-4 built:

  ```
  row 0: nothing matched, so Stash draws no row here
  row 1: drawing on the canvas
  row 2: drawing on the canvas
  ```

  2 rendered rows, 3 lines, 2 canvases, 0 errors. So the empty branch is right
  and only loses to the kind branch, which answers first.
- **What should happen.** The empty reason wins over the kind reason, because it
  is the one that describes what is on screen. This is commit `26d85f6`'s own
  finding, that every fallback line was prefixed "Stash's carousel" including
  the row Stash draws no carousel for, surviving in the branch that fix did not
  cover.
- **Rule.** 6.22 rule 2, absent is permanent and says so, and 6.21, errors say
  what happened.
- **Ranked third** because it needs a Studios, Tags, Galleries, Images, Groups
  or Markers row whose filter has gone empty, which is uncommon, and because
  what is lost is a console line rather than anything on the page.

### 3.4. Ascension's rank badge lands 5.7 to 6.6px from the theme's on about three in ten badged cards. (build)

1440, dark, reduced motion, four runs across two builds, badges matched by
performer id, ten performers badged on both.

- **What happened.** Seven of the ten agree on the badge's y at **354.20**,
  with x within 0.02px and width identical to the hundredth. The other three do
  not:

  | performer | canvas badge y | theme badge y | out by |
  |---|---|---|---|
  | 111 | 354.20 | **348.48** | 5.72 |
  | 191 | 354.20 | **348.48** | 5.72 |
  | 358 | **360.80** | 354.20 | 6.60 |

  Across all badged cards the theme shows two positions, 354.20 (49 cards) and
  348.48 (7); the canvas shows 354.20 (13) and 360.80 (1). The two builds
  disagree about which card gets which.
- **The mechanism is in the host's anatomy.** The theme's `.card-section` is the
  real chin, `[1, 345.81, 278, 73.59]`; the canvas host's is an 11.19px shim at
  `[8.69, 354.20, 262.61, 11.19]` carrying only the country span. Ascension
  positions against what it finds, so the badge follows the shim, and the shim's
  y is computed by `badgeRow` and `captionRowH`, which front-adopt records as
  copied out of `grid/src/grid.ts` because that file does not export them. On a
  card whose real chin wraps differently the two computations part company.
- **What should happen.** The shim's y tracks the DOM card's badge row on every
  card, not on seven in ten. The honest first step is the `export` front-adopt
  and front-back have both asked for, so the two copies cannot drift further.
- **Rule.** The parity contract, and 6.20, theming a third-party plugin means
  giving its code the element it is looking for rather than an approximation of
  it.
- **Ranked fourth** because it is a few pixels on a small badge that stays
  inside the card either way, and because only a reader who knows both pages
  would see it.

---

## 4. What passed, so the fix lane need not re-verify it

**Determinism, the real three-row page.** Six cold loads at 1440 by 1520,
identical in every structural invariant: **3 rows, 3 canvases on rows 0, 1 and
2, 24 hit anchors, 24 card hosts, 16 favourite buttons, 16 flip controls, 3
strips, 3 log lines reading `0, 1, 2` in document order, no duplicate line, no
row whose line contradicts the document, rows 282.80 / 509.80 / 509.80, card
signature `tR--s-------------|t|rating,age,o,scenes`, `ascension: true`, 0
horizontal overflow, 0 uncaught errors, 0 `console.error` calls, 2 swallowed
writes**. The node count runs 767 to 797 because row 2 is a randomly sorted
saved filter, which front-back records.

**Determinism, the eleven-row page.** Fifteen cold loads at 1440 by 1520:
**11 rows, 8 canvases on rows 0 to 7, fallbacks 8, 9 and 10, 0 empty rows, 64
hit anchors, 64 hosts, 32 flip controls, 32 favourite buttons, 11 log lines
reading `0,1,2,3,4,5,6,7,8,9,10`, 0 duplicates, 0 mismatches against the
document, `{budget: 8, share: 8, foreign: 0, contentRows: 11, drawableRows: 11,
contentAnswered: true}`, 0 `could not take a WebGL context`, 0 not-drawn lines,
0 PixiJS warnings, 0 uncaught errors, 0 `console.error` calls, 0 horizontal
overflow, 2 swallowed writes**, every one of those constant over all fifteen.

**The first load a stranger sees, sampled every 50ms from the first script.**

| | the owned page | the theme's |
|---|---|---|
| `refract-owned-front` on the body | **471 ms** | never |
| first canvas and first 8 hit rects | **609 ms** | first 75 DOM cards at 746 ms |
| complete, 3 canvases and 24 hits | **1,645 ms** | complete at 1,922 ms |
| the theme's DOM cards at any sample | **0** | 270 |

There is no flash: not one sample of the owned load holds a DOM scene or
performer card.

**The five widths.** 3 canvases, 3 log lines in document order and 0 horizontal
overflow at every one; hits 24 / 20 / 18 / 15 / 15 and rows 282.80 / 509.80 /
509.80 down to 807 and 263.19 / 490.19 / 490.19 at 600 and 390, which are round
4's own numbers. 0 errors and 0 not-drawn lines at each.

**Resize, both directions, with a settle after each.** `390, 1600, 390, 1440`
and `1440, 390, 1600, 1440` in one document: back at 1440 both read **3
canvases at 1416x230 / 1416x457 / 1416x457, 24 hits, 28 sub-targets, 16
favourites, 16 flip controls, rows 282.80 / 509.80 / 509.80, 0 overflow, 0
errors**, which is the cold-load reading exactly. The eleven-row page survives
the same trip: 11 rows, 8 canvases, 11 lines in order, 0 errors.

**A resized row releases its cards while off screen and takes them back on
sight.** After `390, 1600, 1440x1520` the eleven-row page reads 8 hits on rows
0 to 3 and 0 on rows 4 to 7, which are entirely below the fold; ending the same
resize at 1440x2000 puts row 4 on screen and row 4 has its 8, and at 1440x2600
rows 5 and 6 do too. Scrolling down fills every one of them. **Every row a user
can see has its hit rects after a resize.** It differs from a cold load, which
mounts all eight rows' cards whether or not they are on screen; nothing is lost
either way and it is recorded here so the next reviewer does not re-find it.

**Modes.** Light hands the whole page back cleanly (0 canvases, 0 hits,
`refract-owned-front` never applied, the theme's 75 and 195 cards, log
`falling back to the theme front page: light mode`, 0 errors, 0 overflow); see
finding 2 for the help text, not the behaviour. Lite draws, signature
`tRl-s-------------|t|...`, body carries `refract-lite` beside
`refract-owned-front`, 3 canvases, 24 hits, 0 errors. Reduced motion draws and
the card back swaps without a turn. Reduced transparency draws unchanged, which
is F12.

**Route lifetime.** Five client-side navigations out (`/scenes`, `/performers`,
`/scenes`, `/studios`, `/performers`) and `history.back()` each time: 3
canvases, 24 hits, 3 strips, 24 hosts, **0 orphaned `.refract-front-hit` and 0
orphaned canvases on all five returns**, 18 row lines over 6 mounts which is
exactly 3 per mount, 0 errors.

**Every control reaches Stash's own destination.** Card body
`/scenes/199318?qsort=date&qfp=1&continue=true`; the scrubber strip the same
with `&t=1120.1`, identical on both builds; studio `/studios/1189`; avatar
`/performers/1113`; the back's media stills `/scenes/58672`, `/scenes/58684`,
`/scenes/58686`. The favourite button flips `aria-label` and `aria-pressed` in
both directions (`Add Amber Loveee to favourites` / `Remove Amber Loveee from
favourites`, false / true / false) and its `RefractFrontSetFavorite`
`performerUpdate` mutation was swallowed by the guard, so nothing reached the
database.

**Accessible names, read from Chrome's own tree over 92 elements: zero empty.**
24 card rects named with the scene or performer title; 28 sub-links named with
the studio, the performer or `Tags of <title>, N.`; 16 favourites
`Add X to favourites` / `Remove X from favourites` with `pressed` true on the
favourites row and false on the other; 16 flip controls `Flip card`.

**Keyboard.** The house ring `rgb(192, 132, 252) solid 2px` at 2px offset with
`:focus-visible` matching on all six control types (card rect, studio, avatar,
tag pill, favourite, flip). **Seventy real Tab presses walk the page in visual
order** and land on **zero zero-size stops**: navbar, see-all, then each scene
card's heart, card rect, studio, avatar and tag pill in turn, the two arrows,
then each performer card's rect, favourite and flip control. The `0 x 0`
anchors a naive selector counts (`.refract-grid-host-id`, `mv-add-btn`) are
skipped by Chrome and appear nowhere in the trail, so round 4's reading holds.
The four out-of-order stops at the end of row 0 are the Advanced Rating
plugin's own buttons on clipped cards, which front-adopt already records.

**The reachable set on a scene card is the theme's.** With a real pointer on
card 199318, the canvas card offers 5 elements with a box and the theme's
offers 6; the extra one is the DOM's chin title link, whose href is the same
scene link the canvas's full-card rect already carries, so nothing is
unreachable. Stash's own `.card-popovers` buttons are 0 by 0 on the theme's
card too, hidden by `refract-minimal-cards`, so they are not a gap.

**An explicit "1" behaves exactly like unset.** `ls` reads "1", 3 canvases, 24
hits, 28 subs, 16 favourites, 16 flip controls, rows 282.80 / 509.80 / 509.80,
0 overflow, 0 errors, 0 not-drawn lines.

**The whole card, pixel against pixel.** The resting scene card, canvas against
the theme's for the same scene at the same coordinates under reduced motion:
best alignment **dx 0, dy 0**, mean absolute difference 10.83 over the card,
7.75 in the chin. That sits inside front-inventory's own measured range for the
same four covers (6.42 to 11.33) and is the bake convention rather than
anything this round introduced. `shots/unset-rest-card.png` and
`shots/off-rest-card.png` are the pair, and the two are the same card:
studio wordmark, avatar, tier marker, tag pill, duration pill, title chin.

**The cost.** 758 nodes against the theme's 27,992 on the same three rows; 0
`<video>` elements against 75; 0 tag anchors at rest against 2,406.

---

## 5. For the ledger

- **`__refractFrontGates().config.ascension` is a dead field.** It is declared
  in `grid/src/settings.ts:168`, set at line 195 from
  `!!document.querySelector('.hon-battle-rank-badge')`, and **read nowhere in
  `grid/`, `grid-scenes/`, `grid-entities/` or `pages-front/`**. It is also
  racy rather than constantly false: on six cold loads of the real page it read
  **true** every time, and on fifteen loads of a heavier fixture it read false
  on twelve. The existing row says fixing the read-out means reading something
  other than the class; the cheaper answer is that nothing consumes it, so it
  can go. `refract-has-ascension` is now present on the body on BOTH builds,
  which the round-4 row says was not so.
- **The mount signature carries Stash's star precision and can be read before
  Stash has answered.** `configSignature` ends `|<starPrecision[0]>|<pills>`,
  and on a load where `ratingSystemOptions` has not landed the line reads `|f|`
  (full) rather than `|t|` (tenth). The rows poll `refreshConfig()` every 250ms
  and rebake on a changed signature, so the page corrects itself, but the ONE
  line the log prints about what it baked can be wrong. Never seen on the real
  page in six cold loads; seen on 11 of 15 loads of a fixture that delays the
  configuration response. Worth a line because the next reviewer who sees `|f|`
  will not know whether it is the build or their rig.
- **The canvas Ascension badge computes `pointer-events: none` where the
  theme's computes `auto`.** front-adopt recorded the opposite and recorded
  what the `auto` cost: a 30 by 11px hole in the card's own link. On the
  deployed build the hole is gone and a click on the badge opens the performer,
  where on the theme's card the same pixels open nothing. The canvas is ahead
  here; recorded so it is not read as a divergence to "fix".
- **`stamped.sh` reads `entity/pre-light.js` out of its own directory.** A lane
  that copies only `probe.js` and `stamped.sh`, as the preamble asks, cannot
  run a light-mode measurement at all: the prescript is missing, the page boots
  dark, and the runner reports `__wrongmode` three times and refuses to print
  numbers. The failure is honest but its cause is not stated anywhere. Copy
  `tools/measure/entity/` beside the two files, or teach `stamped.sh` to fall
  back to the shared path.
- **The row log's indices are configuration indices, not document indices.**
  On a page with an empty row the two part company: with `FindScenes` empty the
  document has two rows and the log says `row 1: drawing` and `row 2: drawing`
  for them. front-fixes-4 note 4 states this deliberately and it is the right
  call; it belongs in the ledger so the next reviewer does not read it as an
  off-by-one.
- **The round-4 rig asks are still outstanding.** `PROBE_MODS` and
  `PROBE_TARGETS` are still absent from the shared `tools/measure/probe.js`, so
  a ctrl-click is still an ordinary click; `PROBE_ACTIONS`' `scroll` step still
  dispatches `Input.dispatchMouseEvent` with `type: mouseWheel` rather than
  `Input.synthesizeScrollGesture`, so the wheel is still untestable; and
  `PROBE_MEDIA` is still applied after the settle, so a mount signature on a
  reduced-motion run reads without the `m` while `config.reducedMotion` reads
  true. Sixth round for the first two.
- **The guard's own console error.** Every run on either build records exactly
  one `console.error`, an Apollo `go.apollo.dev/c/err#...configurePlugin` line.
  It is the guard answering stash-tv's `ConfigurePlugin` with `{"data":{}}` and
  Apollo objecting to the missing field. It is the rig, not the build, and it is
  the only `console.error` on the page.

---

## 6. What I could not exercise

- **Flipping the switch mid-session.** The seeds lock the key on
  `Storage.prototype`, and the unseeded run that the default now makes possible
  cannot be combined with a write the guard would swallow anyway. Rounds 2, 3
  and 4 did not exercise it either.
- **The wheel**, for the harness reason in section 5.
- **A touchscreen.** No touch events were dispatched, so finding 1 is measured
  as geometry and the drag results are mouse-only mechanisms.
- **Seven of the eight accents.** Only `refract-purple` is configured on this
  instance, so every ring and rim reading is one hue's.
- **The canvas's own colour in light mode**, because the page refuses there by
  design.
- **The sparse entity.** Every scene card in row 0 has a studio, at least one
  performer and a tag count on both builds, and every performer card in rows 1
  and 2 has a photograph, so a card with nothing to draw was not on screen in
  any run. The one sparse scene I found (199266, no performers) sits in the
  theme's slide window and outside the canvas's. Round 1 exercised it.
- **An empty row of a DRAWN kind alongside a full one.** The empty-row line was
  reached by answering `FindScenes` with count 0, which empties every scene row
  at once; the two rows in one page could not be separated, because the rows of
  one kind share one query name.
- **A real nine-or-more-row front page.** Every mixed-kind and eleven-row
  reading is the read-only response rewrite rounds 1 to 4 used, with the caveat
  in the preamble above; the server's list still has three entries.
- **The o-count mark on a scene card**, for the fifth round running: no scene in
  row 0 has an o count.
- **Ascension on a heavy page.** On the four-row and eleven-row fixtures the
  plugin badges 13 canvas cards and **zero** DOM cards, so the badge comparison
  had to be taken on the real three-row page and matched by performer id across
  four runs. Why the plugin gives up on a 390-card DOM page is Ascension's
  question, not this surface's.
- **The shared plate on the WebGL performer grid**, where the copied
  `badgeRow` and `captionRowH` behind finding 4 also live.
