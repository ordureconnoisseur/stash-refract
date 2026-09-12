# review5-scenegrid: the WebGL scene grid as the DEFAULT

The release gate for `refract.webglSceneGrid`, which is now ON when the key is
unset. Reviewed on the deployed build at `C:\Users\ethork\.stash\plugins\refract\`,
through the auth proxy on :9998, on the user's real database.

The deployed `refract.js` fingerprints `1dfcb951511c` (sha256, first twelve),
and every file this switch can reach is byte-identical to `entity-pages` at
`e95e56f` with `\r` stripped from both sides:

| file | deployed | `e95e56f` |
|---|---|---|
| `refract.js` | `1dfcb951511c` | `1dfcb951511c` |
| `grid-scenes/dist/refract-scenegrid.js` | `e39e5d045717` | `e39e5d045717` |
| `grid-scenes/dist/refract-scenegrid.css` | `256f42a157ea` | `256f42a157ea` |

`DEPLOYED_FROM.txt` ends `FULL TREE e95e56f entity-pages (overseer, v1.25.0
candidate, inventory complete, defaults on) 2026-09-12 10:33`. The branch has
since moved to `8a77cd9`, and `git diff --name-only e95e56f 8a77cd9` over
`refract.js`, `css/` and `grid-scenes/` is empty (the two commits are review
reports), so every number below is attributable to the deployed hash.

`PROBE_LANE=review5-scenegrid`, port 9243, my own copy of
`tools/measure/probe.js` and `stamped.sh` with the port changed and nothing
else. Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js`, then a seed only where the table below says so.
**The primary runs carry no seed**, which is the stranger's first load; the
`-off` seed is the 1.24 DOM grid for comparison and the `-on` seed proves an
explicit `"1"` behaves like unset. Two instruments written by other lanes were
reused rather than re-written (`sgfix4/pre-nopreview.js`, `rv4-sg/pre-nocover.js`)
and one was written here (`pre-nosound.js`, a read-side response rewrite for the
sound setting; it writes nothing).

Nothing in the repo was changed except this file. Nothing was deployed. No write
reached the database: after the last run `{ configuration { ui } }` holds 10 top
level keys and one `refract` object with 52 keys, **no `own*` and no `webgl*`
key at either level**; scene 202 still reads `o_counter: 9`, `rating100: 90`,
`organized: false` and its same ten tags, and scene 419 `o_counter: 0`,
`rating100: null`. Every run's swallowed count is 1, stash-tv's
`ConfigurePlugin`, except the two runs that clicked something.

---

## 1. Verdict

Four of the five round-4 findings are closed on my own numbers without using the
fix lanes' scripts, every inventory item the three build lanes claimed is true on
the deployed build, and on everything I could count the canvas card is at parity
with the 1.24 DOM card or ahead of it: identical tag list item for item and href
for href, identical queue hrefs on two pages, identical selection and bulk-edit
hand-off, identical zoom and resize behaviour, better accessible names, a keyboard
route into both hover lists the DOM card does not have, and style recalculation
6.1 times cheaper on 1,099 nodes against 18,332. **This switch is not yet safe to
ship as the DEFAULT**, for one reason: the DOM scene card's **hover scrubber is
gone** and nothing says so, so a user who drags along the bottom of a card to find
the moment they want gets no frame, no timestamp, no marker and no `col-resize`
cursor, and a click there opens the scene at 0:00 where the 1.24 card opens it at
`t=4426.666`.

What would embarrass the author first is that the same theme, in the same
release, with the same defaults, **draws that scrubber on the home page and not on
`/scenes`**: `pages-front/src/preview.ts` ports it frame for frame and I watched
it work on the live build at 1440 a minute after watching it not work on the
scene list. The second embarrassment is the copy: the switch's help text used to
end with "Two things are not drawn yet", both of those were closed, and the
sentence that replaced them is "Same cards, same toolbar, same filters", which is
now the one claim on the row that is not true.

---

## 2. Re-verification

Left column is `docs/briefs/review4-scenegrid/REVIEW.md` and the three build logs
named in my brief. Status is what I measured on the deployed build by those
documents' own steps; the last column is my number beside theirs.

### 2.1 The round-4 findings

| # | Round-4 finding | Status | Mine against theirs |
|---|---|---|---|
| N1 | The selection checkbox disappears the moment the pointer arrives on it | **Closed** | the 28px box: rest **151.79 / 46.33**, card body hovered **83.73 / 27.26**, pointer on the control **80.35 / 26.45**, straight from the gutter **80.28 / 26.40**, against the DOM's 145.59 / 45.51, 83.20 / 24.96, 80.72 / 24.22, 80.65 / 24.10. Round 4 read 152.3 / 47.5 for the last two rows, which is its own resting card |
| N2 | Crossing a performer circle, the O counter or Advanced Rating's button drops the card out of hover and stops the preview | **Closed** | `hoveredCards [0]`, `checksDrawn [0]` and `preview.index 0 / attached true` at all five points; whole-card MAD against its own rest **38.67 / 36.89 / 39.13 / 43.56 / 35.33** (body, checkbox, O pill, circle, favourite) against the DOM's 39.77 / 39.18 / 40.33 / 48.69 / 37.16. Round 4 read 3.14 and 9.27 on two of those. `oPillsHovered` reads `[0]` only on the O pill |
| N3 | The two pill shadows are drawn at 12 and 40 per cent of the DOM's | **Closed** | O-pill glow, the eight rows above its top edge in accent units: canvas `23.71 23.30 24.33 25.42 26.12 27.79 28.65 30.17` against the DOM's `23.86 23.86 24.53 25.74 26.91 27.73 29.71 30.48`, **mean absolute difference 0.43** (the lane read 0.42; round 4 read a flat line). Interior 25.52 against 25.31. The clear columns between the two count pills: MAD **0.72** against round 3's 5.00. Duration pill drop shadow, 8 rows below: MAD **0.56** (the lane read 0.72) |
| F12 (round 1) | The duration pill lacks the DOM's backdrop blur | **Still open by ruling**, correctly scoped | pill interior **90.73 against the DOM's 97.81**, a gap of 7.08 grey levels in my window (the lane read 87.36 against 94.04 in its own). `.stash-o-count` and `.stash-tag-count` compute `backdrop-filter: none` on the live DOM card; only `.stash-duration-pill` has `blur(10px) saturate(1.4)`. The ledger row's wording is now right |
| N4 | `prefers-reduced-transparency` has no defined behaviour | **Closed** | the signature carries the mode: `t-m-s-----r------` to **`t-mrs-----r------`**. Card 1 (scene 419, untiered) whole card, base against reduced transparency: canvas **0.195**, DOM 0.128, where round 4 read 0.088 for the canvas. Its top rim moves **88.23 to 86.66** on the canvas and 90.45 to 88.73 on the DOM. Whole viewport 1.16 against 1.18 |
| N5 | The duration pill's own text shadow is a third raw device-pixel shadow | **Closed** | `grid-scenes/src/plate.ts` now writes `shadowBlur = 2 * R2` and `shadowOffsetY = 1 * R2`. Five raw sites remain in that file (the banner's neon chain, the avatar halo, the studio logo's and the studio text's ink, the tier ribbon and sparkle), which is the count the ledger carries |

### 2.2 Rounds 2 and 3, spot-checked

| # | Finding | Status this round |
|---|---|---|
| N1 (r3) | Hovering a card blanks its cover to black | **Closed.** 26 samples per card over the first 1.6 s on four cards: the lowest sample is **103.0, 100.8, 126.3, 123.4** against each card's own preview-blocked hovered cover of 103.3, 101.5, 127.0, 124.3, so 99 to 100 per cent of it. A black lead-in frame reads 0 to 0.5 on this library |
| N2 (r3) | The canvas draws every card's checkbox while a selection is running | **Closed, to the hundredth.** Card 4's 28px box with two cards selected reads **104.16 / 6.03** and with nothing selected **104.16 / 6.03**; the DOM reads 103.84 / 6.50 in both |
| N1 (r2) | The hover preview runs once per page load | **Closed.** Ten consecutive hovers on ten cards, a real move to the gutter between each: every `src` is the hovered card's own scene, `preview.index` tracks the card, MAD from each card's own rest cover **8.79 to 71.83**, largest consecutive-frame MAD 7.26 to 59.68, `held` 1 to 2 across the whole run, 0 `<video>` elements throughout |
| N2 (r2) | The drawn checkbox is painted under the rating badge | **Closed.** Card 0 checked, pointer parked off: canvas **126.93 / 40.46** against the DOM's 129.84 / 37.48 |
| N3 (r2) | A truncated title can lose its ellipsis | **Closed**, eyeballed rather than profiled this round: card 1's title truncates to "LoveRachelle2 - I Loves Hit And Scat..." on both builds (`shots/nocover-on.png`, `shots/nocover-off.png`) |
| N4 (r2) | The source lists Advanced Rating's button as not drawn | **Closed.** 40 of 40 cards carry `.adv-favourite-card-btn`; the console prints exactly two lines |

### 2.3 The inventory items the three build lanes claimed

Each verified on the deployed build, against the DOM card where the claim is a
comparison.

| Lane and item | Status | My number |
|---|---|---|
| **fixes-4**: the card's hover is the union of its parts | **True** | see N1 and N2 above; `hoveredCards [0]` at the card body, the checkbox, the O pill, a performer circle and the favourite button |
| **fixes-4**: the O pill has a hover state of its own | **True** | `oPillsHovered [0]` on the pill and `[]` everywhere else; the pill's own accent interior moves on hover |
| **fixes-4**: the card scales 1.04 and no longer lifts, targets and picture together | **True** | hovered host **11.54, 143.92, 284.11, 165.93** against the DOM's 11.54, 143.90, 284.15, 165.93; checkbox 27.14, 162.43, 18.20 against 27.14, 162.42, 18.21. At 390 the two builds' boxes agree to 0.14px in x and 0.03 in y on every target except the third party's favourite button (1.0px) |
| **fixes-4**: pill shadows corrected (N3), text shadow corrected (N5), reduced transparency answered (N4) | **True** | above |
| **fixes-4**: the console names the gaps | **Superseded** by hosts, which empties the list; see below |
| **tilt**: the tilt corners at five pointer positions | **True.** Worst corner **0.076 measured as 0.080px**, against the ruling's 0.1 | canvas against DOM at (60,180), (250,180), (170,240), (60,275), (250,275): worst 0.070, 0.080, 0.040, 0.050, 0.080 |
| **tilt**: the glare at the same five | **True.** Worst opacity **0.0010**, worst angle **0.06 degrees**, against the ruling's 0.001 and 0.5 | 0.0337/0.0327, 0.0952/0.0953, 0.1026/0.1028, 0.0864/0.0863, 0.1480/0.1489; angles -130.62/-130.61, 129.79/129.79, 36.14/36.08, -48.64/-48.64, 49.48/49.47 |
| **tilt**: the preview plays on the tilted card | **True** | on the hovered, settled, tilted card the preview reads `drawn / loaded / attached true`, `paused false`, `index 0`, and the clip moves 22.69 mean channel levels between two samples 800 ms apart |
| **tilt**: lite does not lift the hovered card | **True** | in lite the host's computed transform is `none` at rest AND hovered on both builds, the tilt reports `not active`, glow textures 0, and the card clip's rest-to-hovered MAD is **8.89** against the DOM's 11.27 (the lane read 7.49 against 9.49) |
| **tilt**: a 404 preview costs only that card | **True, exactly.** Eleven hovers on `sortby=random_11`: cards 3 (196103) and 10 (198395) refuse, `badSources` rises 0 to 1 to 2, and cards 4 to 9 between them all draw. The two refused hold their cover with **0 changed pixels** across three samples 420 ms apart; the other nine move 6.73 to 86.80 |
| **tilt**: sound follows Stash's `soundOnPreview` | **True, both ways.** The server reads `soundOnPreview: true` and the layer reads `sound: true`, `muted: true`, `mutedByPolicy: true` (Chrome's autoplay policy). With the config RESPONSE rewritten to false, the same hover reads `sound: false`, `muted: true`, `mutedByPolicy: false`, `volume: 0`, and no `NotAllowedError` |
| **hosts**: the tag list, item for item and href for href | **True, identical.** Trigger href `/scenes/202` on both; portal class, parent `BODY`, box **8, 174.64, 280 x 79.5** against 8, 174.56, 280 x 79.5; background `rgba(12,12,14,0.96)`, border, radius 8px, padding 7px 7.7px, chip font-size 10.08px all identical; **ten chips, same order, same hrefs, same boxes to the hundredth** (`/tags/23 161 162 6 85 341 150 10 5 2678`) |
| **hosts**: the performer read-out | **True, identical.** `data-performer-name` `Kaitlyn Katsaros`, href `/performers/308`, no `title` on either, portal class identical, box **8, 33.45, 140 x 211.19** against 8, 33.47 (the lane reported 0.89px; hovering the card and letting it settle first takes it to **0.02px**), background, radius, image `/performer/308/image` and text all identical |
| **hosts**: both lists open on FOCUS, where the theme's own card opens neither | **True** | `focus()` on the canvas badge shows the portal with all ten chips 900 ms later and `blur()` closes it; the same two calls on the DOM card show nothing. Ring `2px solid rgb(192,132,252)` at `outline-offset: 2px`, `:focus-visible` matching |
| **hosts**: the hover is held on the open list | **True, and ahead of the DOM.** Pointer on the open list: canvas `hoveredCards [0]`, `hold held:true`, preview attached and playing; the DOM card's `.scene-card:hover` goes **1 to 0**. Released correctly on the way out and on the gutter |
| **hosts**: the O pill gained a `title`, the circle lost one | **True** | canvas O pill is a `BUTTON` with `title "9 O"` and `aria-label "O counter for ..., 9. Add one."`; the DOM's is a `SPAN` with the title and no aria-label. The canvas circle carries no `title`, matching the DOM |
| **hosts**: Advanced Rating's button on every card | **True** | 40 of 40 at `perPage=40`, 45 of 45 at `perPage=250`, 26 of 26 at 390 |
| **hosts**: every card that draws a tag pill carries a tag host | **True at every width and route.** 40/40, 24/24, 30/30, 18/18, 26/26 across the sweep; on `/performers/5/scenes` **38 canvas badges against the DOM's 38** with 52 performer links against 52; on `/studios/505/scenes` 1 against 1 and 3 against 3 |
| **hosts**: `knownGaps()` is empty, the console prints no not-drawn line | **True** | the console prints exactly `[refract-scenegrid] registered on SceneCardGrid` and `[refract-scenegrid] drawing the WebGL grid`, on `/scenes`, `/scenes?perPage=250`, `/performers/5/scenes` and `/studios/505/scenes`, on five cold reloads each |
| **hosts**: the list costs 90 nodes, not 1,000 | **True** | `/scenes?perPage=250` holds **1,099 nodes** against the DOM grid's 18,332; `/performers/5/scenes` 1,449 against 4,950 |

### 2.4 The default

| what | result |
|---|---|
| key unset, `/scenes` cold | canvas mounts, `signature t---s-----r------`, 40 cards, 0 `<video>` |
| key `"1"` | **byte-identical to unset** on every count and every target box measured |
| key `"0"` | `falling back to the DOM grid: setting off`, 40 DOM cards, 40 videos, 3,417 nodes |
| the Settings toggle with the key unset | `aria-checked` / `checked` **true**, stored value `null` |

---

## 3. New findings, ranked by how often a user would hit them

### N1. The scene card's hover scrubber is gone, and a click on the strip opens the scene at 0:00 instead of at the scrubbed moment. Build.

**Steps.** `/scenes?perPage=40&sortby=date&sortdir=asc`, 1440x1000, dark, no seed
(the default). Park the pointer on the gutter, move to card 0's centre and let
it settle, then move along the bottom 20px of the card to (80, 296) and to
(250, 296). Read `document.elementFromPoint(153, 296)`, its `cursor`, and
Stash's own `.hover-scrubber` state after each. Then a real click at (250, 296)
and read `location`. Same steps with the `-off` seed.

**What happened.**

| step | the 1.24 DOM grid | the canvas grid |
|---|---|---|
| element under the strip | `DIV.hover-scrubber-area` | `A.refract-scenegrid-hit` |
| its cursor | **`col-resize`** | `pointer` |
| indicator at rest | `bottom: -20px` | no such element |
| pointer at 25 per cent | `bottom: 0`, marker **67.7px**, timestamp **"20:45"**, chin `opacity: 0` | nothing |
| pointer at 85 per cent | `bottom: 0`, marker **226.6px**, timestamp **"1:13:46"**, chin `opacity: 0` | nothing |
| a real click at 85 per cent | `/scenes/202?...&continue=true&**t=4426.666**` | `/scenes/202?...&continue=true` |

`shots/scrub-off-85.png` and `shots/scrub-on-85.png` are the same card at the
same pointer position on the two builds: the DOM card is showing the frame at
1:13:46 with its title faded out of the way, the canvas card is showing the
hover preview from the beginning with the title still there.

**Why this ranks first.** It is not a look, it is a capability, and it is on the
route this switch defaults on for. Stash's `PreviewScrubber` plus `HoverScrubber`
is how you find the part of a scene you meant to open; `08_misc_mid.css` gives
it 60 lines of the theme's own treatment (the 20px hit area at 2246, the accent
marker, and the minimal-mode block at 4155 that overlays it on the watched-progress
bar and fades the chin so the scrub does not compete with the title), so the
theme did not merely inherit it, it designed it. On the canvas card none of it
exists, and nothing on the card says a strip is missing.

**It is worse than an omission, because the same release has it.** The home page's
canvas scene cards draw it. Measured on this same deployed build at 1440 with no
seed: `/` mounts three `refract-front-canvas` rows, the pointer on a card's
bottom strip takes `.refract-front-hit`'s cursor from `pointer` to **`col-resize`**,
the accent marker draws, and the frame under the pointer changes by 25.23 mean
channel levels between 25 and 85 per cent (`shots/home-strip-b.png`).
`pages-front/src/preview.ts` is the implementation, and
`docs/briefs/front-inventory/BUILD_LOG.md` records it matching the theme's marker
at seven pointer positions, matching the rise, the chin fade and the cursor, and
agreeing with `onScrubberClick` to the millisecond on a cold page, including the
no-VTT case. So this is a port between two bundles in one repo, not new work.

**What should happen.** Either draw it, from the module that already exists, or
put it back in `knownGaps()` and in the switch's help text so the console and the
settings row both say it. P6 is explicit: moving a control behind a disclosure is
a legitimate design decision, losing it is not.

**Which rule.** P6 ("Nothing Stash could do before a redesign may become
impossible after it"), 10.3's "Nothing Stash could do before has become
impossible", and the template's test that every difference from the theme's
version is a documented decision or a finding. It is documented nowhere: not in
`knownGaps()`, not in the ledger, not in any of the three build logs, and not in
the switch's help.

**Frequency.** Every scrub, on every card, on the scene list. Build.

### N2. The switch's help text now says "Same cards", which is the one sentence on the row that is not true. Design, one string.

**Steps.** Read the Scene list row at `refract.js:3449` in the deployed build.

**What happened.** The row reads "Draw the scene list in one piece instead of a
card at a time, with one hover preview at a time instead of a video for every
card on screen. **Same cards, same toolbar, same filters.** Falls back to the
1.24 list on the Classic scene card and in light mode."

The two lanes that closed the tilt and the hover lists each asked the overseer to
retire the "Two things are not drawn yet" clause, and the overseer did, correctly:
both gaps are closed and I verified both. But the replacement is a positive claim
where the removed sentence was a negative one, and the claim is now carrying N1.
"Same toolbar" and "same filters" I measured and they are true. "Same cards" is
not, in the one respect a user acts on.

**What should happen.** Either N1 is fixed and the sentence stands, or the
sentence names the gap the way the row used to: "The bottom-edge scrubber is not
drawn yet." The console line has the same question and the same answer, since
`knownGaps()` is what prints it.

**Which rule.** 6.21: a control says what it does, and errors and states say what
happened specifically. 10.1's "a comment is a claim, and an old claim is
measurable" applies to help text at least as strongly.

**Frequency.** Anyone who reads the switch before turning it off. Design.

### N3. Under `prefers-reduced-motion` the canvas keeps the tier halo the theme's own card deliberately drops. Build, or a ruling.

**Steps.** `/scenes?perPage=40&sortby=date&sortdir=asc` at 1440, dark, preview
blocked, pointer parked on the gutter, six screenshots 330 ms apart, with and
without `PROBE_MEDIA="prefers-reduced-motion:reduce"`. Card 0 is scene 202,
Diamond. Profile the eleven rows in the gutter below its bottom edge
(viewport y 306 to 316), which is where a tier halo is the only thing that can
paint.

**What happened**, min and max grey over the six frames:

| | no media feature | reduced motion |
|---|---|---|
| the theme's DOM card | 18 / **247 218 178 129 119 109 100 92 86 79** | 46 / **14 15 15 14 15 14 15 14 15 14** |
| the canvas card | 214 / **224 197 145 133 127 118 112 104 99 93** | 214 / **210 185 137 126 119 112 106 99 94 88** |

Without the media feature the two builds agree: both paint a tier halo into the
gutter and both breathe. With it, the DOM card's halo is **gone** (the rows read
page background) and the canvas card's is **unchanged and pinned at full
strength**. `shots/rmtier-on.png` beside `shots/rmtier-off.png` is the same card
with a bright cyan rim and halo against a plain hairline rim; over the card and
its halo band the two differ by 30.05 mean channel levels.

The DOM's behaviour is deliberate and documented in place. `03_cards.css:1606`
strips the tier animations under the media feature, and the comment on the rule
below it says exactly what that costs: "The whole tier halo and the white keyline
live inside the breathe keyframes ... Stop the animation and a rated card is left
with no edge at all", which is why it hands the tier back `border-color:
var(--glass-border)`. The canvas has no such coupling, so it keeps the glow.

**What should happen.** One of the two, ruled once. 3.7 rule 3 says reduced motion
"strips animation and keeps colour", which is the canvas's reading and arguably
the better one; the theme's own card reads the opposite on every other surface.
What cannot stand is that a reduced-motion user sees rated cards glow on the scene
list and not on a DOM card, with neither behaviour written down. Nothing in the
three build logs compares a TIERED card under this feature: `scenegrid-fixes-4`
measured card 1 for N4 and said in terms that it chose an untiered card, and the
tilt log records only that six glow textures survive.

**Which rule.** P5 (a defined behaviour in five conditions, and "nobody checked"
is not one), 3.7 rule 3, and the template's documented-decision test.

**Frequency.** Only for users who set the OS preference, but for them it is every
rated card on the list, permanently. Build, after a ruling.

### N4. The performer avatar does not pop on hover, in the picture or on the target. Build, already named but not ranked.

**Steps.** Same page and width. Hover card 0 and let it settle, then read the
first performer circle's box on each build.

**What happened.** At rest the two agree: canvas **26.39, 249.55, 26 x 26**
against the DOM's 26.42, 249.56, 26 x 26. Hovered, the DOM's takes
`.stash-performer-link:hover`'s `transform: scale(1.18) translateY(-2px)` and
becomes **17.06, 245.34, 32.88 x 32.46**; the canvas's is **21.30, 250.45,
27.04 x 27.04**, which is the resting 26px circle under the card's own 1.04 and
nothing else.

`docs/briefs/scenegrid-hosts/BUILD_LOG.md` section 6 records this and explains
why the CSS had to be neutralised the moment the class went on the anchor (a hit
rect that grew while the picture did not is the bug fixes-4 exists to have
closed), and hands the drawing half on. That is a deferral, not a decision, so it
belongs here with a number beside it: it is the one hover response on the card
that the DOM does and the canvas does not.

**What should happen.** Draw the pop and move the target with it, in one place,
now that the class is on the anchor.

**Frequency.** Every pointer that crosses a performer circle, which is a third of
the width of the pill row. Low harm: the read-out still opens and the link still
works. Build.

---

## 4. What passed, so the fix lane need not re-verify it

**Errors.** Zero uncaught errors and zero unhandled rejections in every run in
this review except the two that opened a scene, which end with the same three
environment errors on both builds. `window.__consoleErrors` holds one entry on
every run, an Apollo complaint about the write guard's stubbed `ConfigurePlugin`
response, which is the guard and not the build.

**Five cold reloads** of `/scenes?perPage=250` at 1440, identical every time:
45 cards, 45 hits, 45 checkboxes, 45 hosts, 45 tag badges, 46 performer anchors,
45 favourite buttons, 45 Multiview buttons, 45 covers drawn, 6 glow textures,
canvas 1494 x 1120 in both CSS box and backing store, signature
`t---s-----r------`, 0 `<video>`, 1,099 nodes, 0 horizontal overflow, 0 errors,
1 swallowed write, two console lines.

**Four mid-session gate flips**, by changing what `getItem` returns under the
running poll: 1,039 nodes with 40 hits and one canvas on, 3,417 nodes with 40 DOM
cards and 40 videos off, reversible every time, `#root` alive with the same four
children throughout, no orphan host, checkbox or canvas in either direction,
0 errors.

**Relayout**, 1440, 968, 807, 600, 390, 1600, 390, 1440 in one session:

| width | cols | card | canvas | hits = checks = tags | nodes | overflow | errors |
|---|---|---|---|---|---|---|---|
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 1099 | 0 | 0 |
| 968 | 3 | 304.67 | 1022 x 1120 | 24 | 846 | 0 | 0 |
| 807 | 3 | 251.00 | 861 x 1120 | 30 | 918 | 0 | 0 |
| 600 | 2 | 276.10 | 624 x 1120 | 18 | 774 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 870 | 0 | 0 |
| 1600 | 5 | 305.20 | 1654 x 1120 | 40 | 1039 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 870 | 0 | 0 |
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 1099 | 0 | 0 |

CSS box and backing store equal at every width. `PROBE_RESIZE` in both
directions (`390x844,1600x1000` and `1600x1000,390x844`) lands on those same
numbers with 0 errors.

**Tab cycles with all three grid switches on**, which is now simply the default.
Two full cycles per page, real selector-resolved clicks:

| page | tab | route | scene-grid hits | which canvas | nodes | cycle 2 | errors |
|---|---|---|---|---|---|---|---|
| performer 5 | Scenes | `/performers/5/scenes` | **40** | scene grid | 1449 | identical | 0 |
| | Galleries | `/performers/5/galleries` | 0 | entity grid | 914 | identical | 0 |
| | Images | `/performers/5/images` | 0 | entity grid | 1058 | identical | 0 |
| | Groups | `/performers/5/groups` | 0 | none | 858 | identical | 0 |
| | Appears With | `/performers/5/appearswith` | 0 | performer grid | 1514 | identical | 0 |
| studio 505 | Scenes | `/studios/505/scenes` | **4** | scene grid | 788 | identical | 0 |
| | Performers | `/studios/505/performers` | 0 | performer grid | 769 | identical | 0 |
| | Subsidiary Studios | `/studios/505/childstudios` | 0 | entity grid | 771 | identical | 0 |

Exactly one canvas on every tab and never two, `#root` keeps the same four
children, and cycle 2 lands on cycle 1's numbers node for node. The studio's
Galleries, Images and Groups tabs are present at zero size, as the previous rounds
recorded. **A warning for the next lane:** the performer strip's sixth `.nav-link`
is a third-party plugin's "Edit Tags" tab, and clicking it adds about 9,100 nodes
that never come back (10,633 from 1,514, and every later tab stays above 10,000).
That is the plugin, not the grid; a run that clicks nth=5 reports a leak that is
not this switch's.

**Navigation.** A real click at (153, 300) after a 2,400px scroll opens
`/scenes/3148`; `history.back()` returns to `/scenes` at scroll **2400 exactly**
with 40 hits and 40 covers, on both builds. Away to `/performers` and back
restores the same. The canvas page height is 8,739 and stable across the trip;
the DOM's moves 10,267 to 9,630 to 9,799 as its lazy cards resolve.

**Selection and the edit hand-off.** Real clicks on two checkboxes take the
toolbar to `1` then `2` on both builds, with the identical toolbar button set
appearing (Select None, Select All, Play, edit-existing, delete). Clicking
edit-existing opens Stash's "Edit 1 Scene" dialog on both; Cancel closes it and
leaves the selection, the canvas and 40 live cards intact, 0 errors, nothing
written. Round 4 could not reach this dialog; it works.

**Keyboard and focus.** 40 hits, every one `tabIndex 0`. Space on a focused
checkbox takes `aria-checked` false to true and the toolbar to `1`. The house
ring `2px solid rgb(192, 132, 252)` with `:focus-visible` matching on the
checkbox, the tag badge and the performer circle. Accessible names on the canvas
card are better than the DOM card's: `link "9 Girl Scat Orgy_SCAT"`,
`checkbox "Select 9 Girl Scat Orgy_SCAT"`, `button "O counter for ..., 9. Add
one."`, `link "Tags of ..., 10."`, `link "Kaitlyn Katsaros"`, against the DOM's
unnamed link and a bare `link "10"`.

**The zoom slider**, driven by real clicks on the track: card width
**226 / 273.2 / 462** and 6 / 5 / 3 columns, identical on both builds, hits and
tag badges following, 0 errors.

**The queue hrefs.** Ten canvas hrefs against the DOM build's ten, character for
character, on page 1 (`/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true`
and the nine after it) and page 2 (`/scenes/3113?...&qfp=2&continue=true` and the
nine after it): identical.

**Modes.** Light hands the page back to Stash's 40 DOM cards with
`falling back to the DOM grid: light mode`, 0 errors. Lite keeps the canvas,
drops the glow textures to 0, signature `tl--s-----r------`, no hover transform
on either build. Reduced motion keeps the canvas and the glow, signature
`t-m-s-----r------`, tilt not active, 0 renders. Reduced transparency:
`t-mrs-----r------`.

**The sparse entity.** A list filtered to scenes with no performers, no tags and
no rating renders 40 cards on both builds with the same hrefs including the
queue criteria character for character, no tag badge, no circle, no O pill, the
same boxes, and a whole-card difference of 9.67 mean channel levels, which is the
cover-resampling row in the ledger.

**The empty result.** `/scenes?q=zzqqxxnothingmatches` renders **523 nodes on both
builds**, no canvas mounted (the grid logs only its registration line), the same
Stash blank list. There is no empty state on either, which is section 9's open
honesty and not this switch's.

**The failed cover.** With every `/screenshot` redirected to a 404 the canvas
mounts 40 cards and draws **0** covers, and both builds render the same card: an
empty dark plate with the star, the tier ribbon, the studio logo, the avatar, the
pills, the resume bar and the title all intact, no retry affordance on either.
The canvas is marginally ahead: the DOM shows the browser's broken-image glyph in
each card's corner and the canvas shows nothing.

**The resume progress bar.** Drawn, and at the right width: scene 202's
`resume_time` is 5247.66 of 5602.92, and the fill's bright columns end between
250 and 260 of 271 on both builds, which is 94 per cent.

**Touch targets.** Checkbox 17.5 x 17.5, performer circle 26 x 26, O pill
33.33 x 15.70, tag badge 35.88 x 15.70, at 1440 and at 390, against the DOM's
17.5 x 17.5, 26 x 26, 33.41 x 15.70 and 36.02 x 15.70. All below the 44px floor,
identically on both builds, so it is the theme's card and not the canvas.

**Performance, re-measured independently.** The style-recalculation probe
CLAUDE.md's open issue specifies, median of five passes of thirty, on
`/scenes?perPage=250` at 1440:

| | WebGL grid | DOM grid |
|---|---|---|
| median | **347.1 ms** | 2,131.4 ms |
| the five passes | 322.6 323.4 347.1 398.1 465.1 | 2005.6 2029.7 2131.4 2150.2 2176.5 |
| document nodes | **1,099** | 18,332 |
| `<video>` elements | **0** | 250 |

6.1x cheaper, in the band the last four rounds read.

---

## 5. The open ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, re-checked on
this build.

- **"The DURATION pill lacks the DOM's backdrop blur."** Still open and now
  correctly scoped. Interior **90.73 against the DOM's 97.81** in my window
  (the lane's 87.36 against 94.04 is the same fact in its own). The count pills
  compute `backdrop-filter: none` on the live DOM card, as the row now says.
- **"The scene grid snaps its hover fades where the DOM transitions them."**
  Still true. `.rating-banner` on the DOM card computes `transition: opacity
  0.5s`; the canvas's banner box is flat from the first frame after the pointer
  lands (96.2 at 0 ms and 96.1 for the next 875 ms). I could not resolve the
  DOM's ease at my screenshot cadence, so the row keeps the fix lane's timing
  rather than gaining mine.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  **No longer true of the scene grid**, and the row needs the exception written
  in: both lists open on this surface, identical to the DOM's item for item, and
  they open from the keyboard where the DOM's do not. `grid/` and
  `grid-entities/` are unchanged as far as this lane measured.
- **"Canvas shadows are DEVICE pixels, not user units."** The count is still
  FIVE in `grid-scenes/src/plate.ts`: the banner's neon chain at 1152, the avatar
  halo at 1036, the studio logo's and the studio text's ink at 1081 and 1101, and
  the tier ribbon and sparkle at 1200. The duration pill's text shadow at 753 now
  carries the factor, so the row's accounting is correct.
- **"A canvas shadow inherits the source's alpha."** Closed for this bundle's two
  pills, measured above; still unchecked everywhere else, as the row says.
- **"The canvas grids ship as PREVIEWS in 1.25.0 ... and the gap is the reason it
  stays that way rather than becoming the default."** **This row is now stale and
  dangerous**: the switch IS the default, and the row still reads as the standing
  ruling. Whoever owns the release should rewrite or retire it, because a reader
  who finds it will believe the opposite of what shipped.
- **"The canvas hover does not draw the theme's 3D tilt or its glare, on any of
  the three grids. RULED for 1.25.0: not drawn, and named."** **No longer true of
  the scene grid.** The tilt and the glare are drawn here, to 0.080px and
  0.0010 opacity. The row should say which grids it still covers.

Rows this round adds:

- **The scene list has no hover scrubber while the home page's canvas scene
  cards do** (new N1). One repo, one release, one card type, two answers. The
  module is `pages-front/src/preview.ts` and its parity is already measured in
  `docs/briefs/front-inventory/BUILD_LOG.md`.
- **`prefers-reduced-motion` disagrees about the tier halo** between the canvas
  card and the DOM card (new N3). Needs a ruling before a fix, because the
  canvas's behaviour is the better reading of 3.7 rule 3 and the DOM's is the
  documented one.
- **The performer avatar's 1.18 hover pop is drawn on neither half of the canvas
  card** (new N4), recorded by `scenegrid-hosts` as handed on rather than decided.
- **The canvas card holds its hover under an open popover and the DOM card does
  not.** `scenegrid-hosts` raised this for the overseer; I reproduce it
  (`.scene-card:hover` 1 to 0 on the DOM, `hoveredCards [0]` and `hold held` on
  the canvas) and it is the canvas ahead of the theme, so the ruling is whether
  the DOM card should be brought up rather than the canvas down.

---

## 6. Environment, so a reviewer does not re-find it

- All six lane dev plugins are gone from `C:\Users\ethork\.stash\plugins\`. The
  only Refract directory there is `refract` itself, so nothing this round needed
  a `pre-mine-wins` style guard.
- `stashUserscriptLibrary7dJx1qPFork` throws `data.data.findScene.performers is
  not iterable` twice on every scene route, and once more after an Advanced
  Rating click, on both builds.
- `ScenePlayer-*.js` throws one null `querySelector` on the leaving half of a
  scene-page round trip, on both builds.
- `stash-tv` writes `ConfigurePlugin` on every load: that is the "swallowed: 1",
  and the guard's stub answer is the single `console.error` Apollo logs.
- **Bare `/scenes` lands on the user's saved default filter, which sorts
  RANDOM** (`sortby=random_19407571`). Every comparison in this review pins
  `?perPage=N&sortby=date&sortdir=asc` for that reason; a run that uses bare
  `/scenes` for a before-and-after is comparing two different card sets.
- Headless Chrome's autoplay policy mutes the preview, so `mutedByPolicy` reads
  true on every hover here. The tilt lane's `PROBE_AUTOPLAY` flag was private to
  that lane's probe copy and is not in the shared one.

---

## 7. What I could not exercise, and why

- **Touch selection.** `grid.ts` gates the long press on `e.pointerType !==
  'mouse'`, and the shared probe dispatches mouse pointers only, so
  `PROBE_DRAG` cannot reach that path. Rounds 1 and 2 measured it with touch
  emulation. It matters here because on a touch device there is no hover, so the
  drawn checkbox is never shown and the long press is the only way into selection.
- **A headed browser.** Everything here is headless Chrome on the machine's real
  GPU at DPR 1. N1 reproduces on three separate instruments (the hit-test
  element, the cursor, and the resulting URL), so it is not a headless artefact.
- **The unmuted sound branch.** `sound: true` with the policy lifted needs the
  lane-private `--autoplay-policy` flag. I proved the read path in both
  directions instead, by rewriting the config RESPONSE.
- **The `duration / 4` lead-in cap.** Every preview in the sets I hovered runs
  long enough that the 0.8 s branch is the one taken.
- **The interactive heatmap and speed overlay.** `scene-interactive-speed-overlay`
  measures 271 x 0 on the DOM card here; no funscripts in this library, so I
  cannot say whether the canvas would draw one.
- **The Classic scene-card fallback.** It needs Stash's own card-style setting
  changed, which is a write to the user's configuration. It takes the same
  `unsupportedReason` path light mode takes, and light mode I verified.
- **A group's scene list with real scenes.** The gate returns `group scene
  numbering` and this Stash still holds one group with `scene_count: 0`.
- **Zoom level 3.** The slider's fourth stop did not resolve from a track click;
  0, 1 and 2 all did, on both builds, with matching card widths.

Evidence, screenshots and probe scripts are in this session's scratchpad under
`rv5-sg/` (`shots/scrub-on-85.png` and `shots/scrub-off-85.png` plus
`shots/home-strip-b.png` for N1, `shots/rmtier-on.png` and `shots/rmtier-off.png`
for N3, `shots/nocover-*.png` for the failed cover, `shots/w390-*.png` for the
narrow width, `shots/ten-*.png` and `shots/lead-*.png` for the two preview
proofs, and the `acts-*.json` action logs for every run quoted above).
