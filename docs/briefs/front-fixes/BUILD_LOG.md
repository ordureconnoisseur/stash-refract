# front-fixes build log

The home page reviewer's thirteen findings, worked through against the
deployed 1.25.0 candidate. Ten were in scope for this lane; the other three
are documented gaps the review itself ranked as such.

Branch `front-fixes`, worktree `C:\Users\ethork\Projects\stash-refract-frontfix`,
based on `entity-pages` at 1faf456. Review:
`docs/briefs/review-front/REVIEW.md` (branch `review-front`, 3c7a8bb).

## Environment

- Stash v0.31.1, this box. The user's live card configuration read off the
  body: `refract-minimal-cards`, `refract-perf-layout-card`,
  `refract-flourish-tiers`, `refract-rating-system-stars`, `refract-purple`,
  `refract-pc-hide-score`, Ascension installed and enabled. Dark, not lite.
- **The theme's deploy directory was never written to.** This lane runs two
  dev plugins that load only its own bundles, with the setting key AND the
  diagnostic globals rewritten so the theme's copies of the same bundles
  stand down and the harness can say which build drew:

  ```
  C:\Users\ethork\.stash\plugins\refract-frontfix-dev\        refract.frontfixFront,   __refractFrontfix*
  C:\Users\ethork\.stash\plugins\refract-frontfix-grid-dev\   refract.frontfixGridPg,  __refractFfGrid
  ```

  That rename is load-bearing. The theme already ships `pages-front` and
  `grid`, so a dev plugin under the same key would put two copies of the same
  bundle on the page and nothing in the output would say whose canvas was
  measured. With the rename, `window.__refractFrontfix.rows.length` is 3 and
  `window.__refractFront.rows.length` is null: this lane's build drew, the
  theme's registered and stood down. Both plugins are removed at the end of
  the lane.
- Probe port **9254**, `PROBE_LANE=front-fixes`, a private copy of
  `tools/measure/probe.js` and `stamped.sh` in this session's scratchpad. The
  write guard on every run; every setting **locked**, not merely set, on
  `Storage.prototype` (the empty-card lane's finding: refract.js pulls the
  server UI config a beat after boot and writes it back over localStorage, so
  a plain `setItem` seed measures the wrong state with plausible numbers).
- The harness copy gained four knobs, all of which this lane needed:
  `PROBE_SETUP` (evaluate JS in the settled page before measuring),
  `PROBE_SHOT_PRE` (capture the REST frame before the pointer moves, so a
  hover diff is two captures of ONE document rather than two runs of two
  documents), `PROBE_HOVER` (move the REAL pointer; a synthetic MouseEvent
  sets no `:hover` and reaches no `pointerenter`), and `PROBE_KEYS` (real key
  events, with a wait between).
- After the last run, the server's `configuration { ui }` holds no
  `ownFrontPage`, no `frontfix*`, no `webgl*` and no other lane's preview key,
  and `frontPageContent` still has its three entries. Nothing was written.

---

## F1 and F2: the cards react to the pointer

Commit `49d1de8`.

**What the theme actually does, and it is not what 6.1 says.** The review
quotes 6.1 ("lift 2px, warm the rim, tilt if enabled") and reports that the
canvas card does none of the three. Measured on the deployed theme with a
real pointer, the theme's card does not do all three either, on this surface
and deliberately: `03_cards.css`'s flat-hover block sets `transform: none
!important; box-shadow: var(--shadow-md) !important` on `.slick-slider
.card:hover`, and refract.js skips the JS tilt for slider cards, both for the
perf reason its own comment records (per-mousemove tilt plus a re-rastered
halo took Chrome to about 2fps on this page). On the hovered DOM card:

| | rest | hovered |
|---|---|---|
| transform | none | **none** |
| box-shadow | `rgba(0,0,0,.25) 0 4px 24px` | **the same** |
| border-color | `rgba(255,255,255,.12)` | **`rgba(168,85,247,.28)`** |

So on the home carousel the theme's hover is the rim, and the rim alone.
**This lane warms the rim and does not lift**, because the page's contract is
that it looks like the theme's page for this surface, and a canvas card that
lifted would be a new divergence rather than a fixed one. The canvas could
afford the lift (it is a sprite offset, no layout, no raster), so if the
overseer would rather have 6.1's letter than the theme's behaviour here it is
a one-line change; it is not this lane's call to make the owned page differ
from the page it is copying.

The six tiers each take their own hover rim and inset, read off the tier
hover rules in `03_cards.css` and confirmed on a live gold card
(`rgb(255,215,120)`, which is `rgba(--tier-color-bright, 1)`):

| tier | rest rim | hovered rim | hovered inset |
|---|---|---|---|
| none | `rgba(255,255,255,.12)` | `rgba(accent,.28)` | none |
| bronze | `rgba(tier,.75)` | `rgba(tier-bright,.85)` | `rgba(tier,.35)` |
| silver | `rgba(tier,.75)` | `rgba(tier-bright,.95)` | `rgba(tier,.40)` |
| gold | `rgba(tier,.75)` | `rgba(tier-bright,1)` | `rgba(bright,.50)` |
| diamond | `rgba(tier,.75)` | `var(--accent-bright)`, opaque | `rgba(tier,.55)` |
| legendary | `rgba(tier,.75)` | unchanged | `rgba(255,255,255,.22)` |
| perfect | `rgba(tier,.75)` | unchanged | `rgba(255,255,255,.50)` |

Diamond's hovered rim really is the ACCENT rather than the tier; that is what
the rule says and the canvas says it too.

The hover frames are baked on the FIRST hover in a row rather than at mount,
so first paint is unchanged (the one metric this page was behind the theme
on) and a hover is a texture swap with no per-frame cost at all.

**Measured, 1440, dark, real pointer held 2.5 seconds.**

| | before | after | theme |
|---|---|---|---|
| scene card, pixels changed | **0.00%** | **1.73%** | 9.98% |
| of which inside the 2px rim ring | n/a | 987 of 1,063 | |
| performer card, pixels changed | 0.84% (the heart alone) | **1.93%** | 3.89% |
| of which rim / heart | n/a | 1,098 / 1,162 | 1,400 / heart / flip tab |

The theme's surplus is the preview video on the scene card and the card-back
flip tab on the performer card, both documented gaps.

Rim colour, compared properly. A canvas rim and a DOM rim sit over different
pictures, so the composite cannot be compared directly; solving the source
colour out of it can. Rest is `.12` white over some backdrop B, so
`B = (rest - .12 x 255) / .88`; hover should then be `.28` accent over the
same B:

| | predicted hover | measured hover | residual |
|---|---|---|---|
| theme scene card, top rim | 74.0, 50.7, 96.1 | 74.0, 51.0, 96.0 | 0.0, +0.3, -0.1 |
| canvas scene card, top rim | 170.8, 153.6, 200.8 | 170.9, 154.0, 200.8 | +0.1, +0.3, +0.1 |
| theme performer card, top rim | 70.3, 47.0, 92.4 | 70.0, 47.0, 92.0 | -0.3, 0.0, -0.4 |
| canvas performer card, top rim | 163.2, 139.3, 198.1 | 163.3, 139.7, 198.1 | +0.1, +0.3, 0.0 |

and the identical -1.6 / +0.9 / -4.0 on both left rims, which is the rounded
corner. The two rims composite the same way.

A tiered card, gold, hovered: the canvas rim goes to exactly
`rgb(255,215,120)`, the theme's own measured value.

`shots/hover-rim-theme-vs-canvas.png`: the scene card's top-left corner at
6x, theme rest, theme hovered, canvas rest, canvas hovered.

**The shared grid gets the untiered rim warm too** (`rgba(accent,.28)` over
`rgba(255,255,255,.12)`, which is `.grid-card:hover` in `03_cards.css`).
Measured on `/performers?sortby=name&perPage=40`, untiered card, real
pointer: 5.54% of pixels change against 0 before, and the rim solve residual
is -0.3 / +0.2 / -0.3 on the top edge and -0.3 / +0.1 / -0.3 on the left.
A TIERED grid card is left alone: that renderer draws no border on one at all
(its tier reads as a baked glow plus an inner bleed), so warming a rim that
is not there at rest would invent an element rather than match one.

**Not drawn, and recorded rather than half-built.** The tier hover rules also
replace the whole box-shadow with a large outer glow stack (`0 0 36px`
through `0 0 220px` in the tier colour, per tier). The carousel bakes no glow
textures at all by design, so a hovered tiered card here warms its rim and
does not gain a halo. On the grid, the DOM card also scales
(`transform: scale3d(1.04)` plus the JS tilt: 49.55% of its pixels change on
hover against the canvas card's 5.54%), which the grid-fixes lane already
recorded.

---

## F3: the performer stat strip is the theme's object again

Commit `fd61ed6`. Shared code: `grid/src/plate.ts` and both cover bakes.

Three faults in one object.

**The rim was the accent where the DOM's is white.**
`16_playing_card.css` declares the pair together for an untiered card,
`--badge-color: var(--accent-rgb)` with `--badge-color-bright: 255, 255,
255`, and its own comment says why: the white stop is what gives an unrated
card's name and badges a white-to-accent metallic gradient rather than a flat
one-colour one. The plate read `--accent-bright` for the second one. Sampled:
the theme's rim 247,245,250, this plate's 188,126,250. The name banner's glow
reads the same custom property, so this is one fact and one fix.

**The fill was an opaque slab.** Read off the live pill:
`background: linear-gradient(135deg, rgba(168,85,247,.42), rgba(168,85,247,.22))`
over `backdrop-filter: blur(6px)`, `border: 2px solid rgba(255,255,255,.95)`.
The plate drew `rgba(10,12,18,0.42)`, sampled 50,45,62 against the theme's
159,126,190: about thirty luminance points BELOW its own surroundings where
the theme's matches the picture beside it. P1. Outer shadows are now clipped
outside the pill the way a CSS box-shadow is, because an unclipped canvas
shadow smears back through a fill that is no longer opaque.

**Both cover bakes washed the bottom 130px of every performer thumbnail** to
`rgba(7,9,14,0.72)`. The DOM card has nothing of the kind.

**Measured card-relative on performer 1760, same settings, same card, home
page**, theme against the deployed build against this one:

| card row | theme | before | after |
|---|---|---|---|
| 150 | 149.3 | 149.7 | 149.7 |
| 250 | 132.4 | 134.1 | 134.1 |
| 340 | 104.7 | 84.5 (**-20.2**) | 102.3 (-2.4) |
| 360 | 135.9 | 88.7 (**-47.2**) | 116.2 |
| 400 | 147.6 | 59.9 (**-87.7**) | 139.0 |
| 417 | 111.9 | 51.2 (**-60.7**) | 132.9 |

Strip band, card rows 330 to 418: mean luminance theme 124.5, before 81.2,
after **129.0**; mean absolute delta against the theme 52.9 before, **24.9**
after. The picture above the strip is untouched (9.5 before, 9.1 after).

`shots/performer-strip-theme-before-after.png`: theme, before, after, side by
side at 1x. The middle card reads as a black bar with purple rings on it; the
right one reads as the theme's frosted glass over the artwork.

**The performer grid carries the same fix**, which is the point of it being
in the plate. `/performers?sortby=name&perPage=40`, card 3 (Aaliyah Hadid,
bronze), card-relative: strip band mean absolute delta against the DOM card
**50.9 before, 23.8 after**; the picture 7.4 before, 6.2 after.
`shots/grid-card-theme-before-after.png`.

**The gap that is left, stated rather than faked.** The 6px backdrop blur
cannot be reproduced by a texture drawn OVER the cover: the blur needs the
picture, and the plate is baked before the picture arrives and is shared
between cards. What the eye reads at this size is the fill's colour and its
luminance relationship to the artwork, and both are the DOM's now. Passing
the cover into the plate would tie the plate's cache key to the thumbnail's
and is a bigger change than the difference warrants; recorded for the
overseer.

**The review's note about legibility.** It asked whether the canvas version,
being more legible, wanted a ruling rather than a revert. The measurement
answers it: the canvas was more legible because it was darkening the
photograph under the chrome, which is precisely what P1 forbids, and the
theme's own labels read fine over glass at this size (`RATING` and `O COUNT`
are white with a `rgba(0,0,0,0.85)` 2px shadow in both builds). Reverted to
parity, not ruled.

---

## F4: the canvas budget is assigned, not raced

Commit `b24bc54`.

Reproduced with the reviewer's configuration: eight `CustomFilter` rows
appended to `frontPageContent` **in the browser only**, by rewriting the
configuration query's response in a prescript. Nothing written; the server's
list still has three entries.

**Before**, five loads at 1440x1520:

| load | canvases | rows that fell back |
|---|---|---|
| 1 | 7 | 0, 2, 4, 5 |
| 2 | 8 | 0, 2, 5 |
| 3 | 9 | 0, 2 |
| 4 | 9 | 2, 4 |
| 5 | 7 | 2, 3, 4, 5 |

with a row left as a 500px empty strip on two of them, and
`__refractFrontGates()` giving "no WebGL context budget left on this page" as
the LIVE reason for every row including the ones that drew.

Three causes.

**1. The gate asked instead of assigning.** `contextsAvailable()` read a
counter the renderer incremented after `await app.init(...)`. Every row's
first render happens before any of those awaits resolve, so every row saw an
empty page and drew; the 400ms poll then re-read the counter, found it full,
and retracted whichever rows it happened to be looking at, which freed
budget, which let others back in. The budget is now an assignment: rows
register, say whether they want a canvas, and the first `MAX_CONTEXTS` in
document order are granted one. The counter is also taken BEFORE the await
rather than after it, so the backstop counts what is outstanding.

**2. Rank is document order, and nothing about a row gives it directly.**
This is the part that took the longest and is the most useful thing this
finding taught. Measured on the eleven-row page, the order in which rows
first ask the gate:

```
ask order   0  1  2  3  4  5  6  7  8  9 10
document    0  1  3  4  5  6  7  8  9 10  2
```

Every PERFORMER row asks before every SCENE row, because each row type
resolves its own query at its own speed, and the `SavedFilter` row asks LAST
of all, because `Control` renders nothing for it until `useFindSavedFilter`
returns. Ranking by ask order put three scene rows out of eight and left
Stash carousels at document rows 5, 7 and 9, in the middle of the page, which
is exactly the fault the review objects to.

What IS reliable is that rows of the same class arrive in document order
among themselves. So the page reads `ui.frontPageContent` on the query it
already runs for the continue-playlist default, turns it into one class
string per row, and each row claims the next unclaimed entry of its own
class. A row's class comes from the url Stash built for it, which is Stash's
own statement of what the row is: a saved filter's carries its criteria
(`?c=`), and every other row's first path segment is its mode. With no
content list it falls back to first-ask order and the read-out says so.

**3. A row whose renderer never started stayed on the page as an empty
strip**, at whatever height the stylesheet gave it. It now says so, falls
back to Stash's carousel, and retries. The retry needed two goes to get
right, and both are worth recording:

- A failed row that gives up its RANK leaves the row it should have displaced
  holding the context, so the budget settles with the wrong eight rows
  drawing and the failure never clears. Measured: the saved-filter row failed
  on all five loads and stayed Stash's carousel. It keeps its rank now.
- Retrying on a changed budget alone was not enough either, because two rows
  can lose the same race and only one context comes back. It also asks
  whether there is room right now. Capped at three attempts, so a machine
  whose WebGL is genuinely gone settles on Stash's carousel instead of
  flickering between the two every 400ms.

**After**, ten loads, two viewport heights:

| | 1440x1520 | 1440x2600 |
|---|---|---|
| canvases | 8, 8, 8, 8, 8 | 8, 8, 8, 8, 8 |
| rows that fell back | 8, 9, 10 every load | 8, 9, 10 every load |
| row heights | identical | identical |

and the live reason is each row's own: "past the page limit of 8 canvas rows"
on exactly the three rows that took it, nothing on the eight that drew. The
read-out also publishes the budget itself, in document order, with each row's
class, what it wants, what it was granted and how many attempts it has made.

**One height that is not ours.** Row 11 reads 500px rather than 509.8 on some
loads at 1440x1520. That is `contain-intrinsic-size: auto none auto 500px` on
a row `content-visibility` has never painted, and the theme's own eleven-row
page reports the same 500 on all five loads. The reviewer's "row 11 at 500"
is the same thing.

---

## F5 and F6: the keyboard

Commit `83b9ab1`.

**Focus survived nothing.** Focus the first visible card and press Right: the
anchor is removed from the document by the virtualiser and
`document.activeElement` is `<body>`. A second Right then does nothing at
all, because the arrow handler is scoped to the row, so a keyboard user could
press Right exactly once. A card about to be virtualised away now hands focus
to the first card in view.

Measured after, 1440, real key events:

| | start anchor still in the document | active element | in the row | visible | row moved |
|---|---|---|---|---|---|
| theme, two Rights | yes | the same anchor | yes | **no** | yes |
| canvas, before | no | `<body>` | no | n/a | yes, once |
| canvas, after | no | a `.refract-front-hit` | yes | **yes** | 1,980px |

1,980px is two steps of three cards at a 330 pitch, so both presses landed.
Five presses (four Rights and a Left) leave it the same way. The theme keeps
focus on the original card and carries it off screen, so this is the review's
second option rather than its first, and on a row that moves under the cursor
it is the better of the two.

**Nine of twenty-eight tab stops were off screen.** The row keeps a card of
margin either side so a slide never shows a hole; those cards are clipped by
`overflow: hidden` and were still in the tab order, at x = -313, -304 and
-130. Anything wholly outside the strip now carries `tabindex="-1"`, per
ELEMENT rather than per card: a card straddling the right edge is itself
visible while its studio link is not, which is exactly the one stop a
per-card test left behind (a studio anchor at x 1520 on a 1416-wide strip).

Measured after: **17 tabbable elements in the row, none of them off screen**,
against 28 with 9 off screen. At the other widths, 12 at 968, 11 at 807, 8 at
600, 7 at 390, none off screen at any of them.

---

## F7 and F8: the marks on the card

Commit `13e92b9`.

**The tag-count mark** was an invented luggage-tag pentagon with a punched
eyelet, drawn in the accent at 0.95. `08_misc_mid.css` paints every scene-card
pill's icon and number `#fff !important`, and its own comment says why (on the
Classic card the tag count is an `<a>` and inherited the theme's anchor colour
while the o-count stayed purple, splitting one row of chrome into two colours
by accident). Sampled: the theme's mark 255,255,255, this one 161,83,237. It
is now the FontAwesome tag path lifted verbatim from `TAG_ICON_SVG` in
refract.js, white, with its own eyelet: canvas `fill` and SVG both default to
the nonzero rule, so the hole is punched the same way.
`shots/tag-pill-theme-vs-canvas.png`.

**The o-count mark had the same colour fault** and was a teardrop where
Stash's is a rotated O; it is now `O_ICON_SVG`, white. The review did not
catch this one because no scene in row 1 has an o-count. The two marks are
also not the same size, `0.85em` and `0.95em` of the pill's own type (8.56px
and 9.58px at Refract's 14px root), which one constant for both had drawn as
one.

**The not-favourite heart** was a hairline outline over a 0.26 white wash:
sampled at its centre 164,161,180, which is the picture showing through,
against the theme's 223,222,224. Three things were wrong and only the first
was in the review:

1. The fill. It is `rgba(255,255,255,0.85)` with `fill: currentColor`, and no
   outline anywhere.
2. The button's `filter: drop-shadow(rgba(0,0,0,0.9) 0 0 2px)`, read off the
   live element, which is load-bearing rather than decoration: the fill is
   translucent, so under the glyph's own interior the shadow is 0.9 x 0.85
   black and the heart composites to a near-flat grey rather than to the
   picture. Predicting the sampled value from the fill alone gives
   241,240,245; with the shadow it gives 222.4,222.2,223.3.
3. The glyph. Stash ships the FA6 heart, whose path fills the 512 viewBox
   edge to edge (bbox 0,32 512x448); this was the FA5 one, inset about 24
   units a side.

Measured after, over the identical backdrop (160.2,155.4,185.4 against the
theme's 160.3,155.8,185.4): **223.0, 222.4, 223.7 against the theme's 223.0,
222.6, 223.7.**

**Two more found while measuring that one.**

The sprite was sized to the heart rather than to the padded texture, which
squashed the whole square into it: the drawn ink measured 48 x 43 against the
DOM glyph's 52 x 48, exactly the ratio of the two. Callers ask for a box with
`heartBox()` now.

The FAVOURITE heart was `#ff4d6d` with a white keyline. Read off the live
button, it is `#f472b6` with four shadow passes and no keyline: the svg's
`drop-shadow(0 0 6px rgba(244,114,182,.7)) drop-shadow(0 1px 4px
rgba(0,0,0,.6))` and the button's `drop-shadow(0 0 6px rgba(244,114,182,.85))
drop-shadow(0 0 14px rgba(244,114,182,.45))`. The shadow blurs are also
divided by the path's own scale factor now, which they were not: a canvas
shadow blur scales with the transform, and at the heart's k of about 0.094 a
literal 14 rendered as one pixel of glow. A pixel comparison of the favourite
heart against the theme's was not possible: the favourites row is a saved
filter whose order is not stable between loads, so the same card is not in
the same place in the two builds. The colours and the four passes are read
off the live computed `color` and `filter` instead.

**The review's "6.6px right and 1px lower" was the button, not the glyph.**
Measured on the live card, hovered: `button.favorite-button` is 50.39 square
with its right edge 16.39 in from the card's and its top 11.50 down; the
`svg` inside it is 48.39 square, centred 35.99 from the right and 36.70 down,
which is what `HEART_SIZE`, `HEART_RIGHT` and `HEART_TOP` already were. The
drawing was exact and the HIT RECT was following the glyph; it follows the
button now.

**And the front row's `refractHeartbeat` is gone.** Its own `syncHeart`
comment already said `16_playing_card.css` kills that animation with
`animation: none !important` in this layout, measured as `animationName:
"none"` on a live favourited card in both states. The grid dropped the code
on that evidence; this file kept it, so a hovered favourite beat here and sat
still on the DOM card beside it.

---

## F9 and F13: honesty, and a ring that never ran

Commit `46c96b3`.

**Ascension.** `knownGaps` added "Ascension's rank badge and score" only when
the config said so, and the config read the body class
`refract-has-ascension`, which refract.js sets on finding `.performer-card
.hon-battle-rank-badge`. This page renders no performer cards, so the class is
never set: the one line that would tell a user what they lost was suppressed
by the same absence that causes the loss. The page asks Stash instead, on one
more guarded query at registration (`plugins { id name enabled }`), and the
mount log waits for the answer rather than printing a list with a line
missing.

Measured after, on this instance:

```
[refract-front] owned front page mounted; card signature tR--s-------------
[refract-front] not drawn yet: Ascension's rank badge and score; the scene
  card hover preview video and its scrubber; the performer hover popup on a
  scene card; the names are on the links; the performer card's flip tab
```

The body class is still absent, and that is correct: it describes a card this
page does not draw.

**`grid/src/settings.ts` has the identical defect** and this lane did not
touch it: the WebGL performer grid replaces the DOM cards too, so
`document.querySelector('.hon-battle-rank-badge')` finds nothing there either
and its own gap list is short by the same line. For the overseer.

**The focus ring.** The bundle set `.refract-front-hit:focus-visible {
outline: 2px solid rgba(255,255,255,.85) }` and a pink one for the favourite
button. Neither runs: the computed outline on a focused card is
`rgb(192,132,252) 2px solid` at 2px offset, from `09_buttons.css`'s
tripled-class rule. They were still a white ring and a pink one waiting for
the day that rule moves, and a raw accent literal outside the preset block
breaches 3.1 rule 1. One rule now, `var(--accent-bright)` at 2px and 2px
offset, so what appears if it ever does run is the ring the user already
knows. Measured after: unchanged at `rgb(192,132,252) 2px solid`, offset 2px.

The same two literals are in `grid` (`style.css` lines 58 and 73),
`grid-scenes` (59 and 89) and `grid-entities` (59, plus a pink at 80). One
shared decision, three other lanes.

---

## What this lane did not do, and why

- **F10, the performer card 56px wider at phone width.** The review says it
  itself: 224 is what slick's shrink-to-fit measurement happened to produce
  rather than a width anyone chose, and the answer is a mobile pass, not a
  copy of 224. Out of scope for a parity lane.
- **F11, the scene row 6.13px taller.** slick clips its own slides six pixels
  short of the card plus its margins. Reproducing that would be reproducing a
  bug. Documented in the owned-front build log and unchanged here.
- **F12, `prefers-reduced-transparency`.** P5 asks for a defined behaviour,
  and the honest one for this page is written down here rather than coded:
  the canvas card has no backdrop-filter to drop (the DOM card is already
  `backdrop-filter: none` and its stat pills keep `blur(6px)` under the
  query), so the owned page and the theme's page are equivalent under it, and
  the reviewer measured the signature unchanged with three canvases drawing.
  That is now a line in a log rather than "nobody checked".

## The regression sweep

Five cold loads of the real three-row page, 1440x1520, identical every time:

| | value |
|---|---|
| document nodes | 449 |
| canvases | 3 |
| hit anchors | 24 |
| DOM cards | 0 |
| row heights | 282.80 / 509.80 / 509.80 |
| card signature | `tR--s-------------` |
| horizontal overflow | 0 |
| uncaught errors | 0 |
| tabbables in the row, off screen | 17, 0 |

Card sizes unchanged: scene 320.00 x 192.00, performer 280.00 x 419.00.

At the five widths, dark: three canvases and no horizontal overflow at 1440,
968, 807, 600 and 390; row heights 282.8 / 509.8 / 509.8 down to 807 and
263.19 / 490.19 / 490.19 at 600 and 390, which are the review's own numbers.
Light mode still falls back (0 canvases, 270 DOM cards, no errors).

Three route round trips out to a scene page and back: three canvases on every
return, 24 hits, no orphaned `.refract-front-hit`, one navigation entry (so
every trip was client-side). The errors that appear on the scene page
(`findScene.performers is not iterable`, the refract.js `insertBefore`, the
`ScenePlayer` chunk) are the pre-existing ones the review already attributed
elsewhere; the home page itself logs none in any run.

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before every commit (this lane does not touch `refract.js`). `tsc --noEmit`
and `vite build` clean in `pages-front` and `grid`; `grid-scenes`'s
`tsc --noEmit` clean against the changed shared code, and nothing there
committed. Both dists committed with their source.

## The `grid/src` functions this lane changed

For the merge, since `scenegrid-fixes` is in the same neighbourhood:

**`grid/src/plate.ts`**
- `bakePlate` (the `bright` stop, and the `accentBright` parameter is now
  unused and renamed `_accentBright`)
- `drawPill` (the glass fill, the clipped outer shadows)
- `bakeHeart` (both states, the shadow scale, the padded box)
- `FA_HEART` (the path constant, FA5 to FA6)
- new: `BADGE_BRIGHT`, `HEART_BOX`, `heartBox()`, `FAV_BUTTON_SIZE`,
  `FAV_BUTTON_RIGHT`, `FAV_BUTTON_TOP`
- removed: nothing

**`grid/src/renderer.ts`**
- `GridRenderer.bakeThumb` (the bottom scrim removed; `GRAD_H` deleted)
- `GridRenderer.plainTex`'s neighbour: new `plainHoverTex()`
- `GridRenderer.dropStatics` (frees the new texture)
- `CardHandle.setHover` (the rim swap)
- new module-level `bakeHoverFrame`, and the `plainHoverFrame` field
- the import list gains `heartBox`; `CardHandle.setHeartHover` and the heart
  sprite's `setSize` call use it

Nothing else in `grid/` was touched, and `grid/src/grid.ts`, `component.ts`,
`index.ts`, `layout.ts`, `settings.ts`, `tiers.ts`, `flags.ts` and
`pluginApi.ts` are untouched.

## For the overseer

1. **The lift.** The theme does not lift a carousel card on hover and this
   lane matched it, against the review's instruction to lift. The reasoning
   and the measurement are under F1; if the ruling is 6.1's letter rather
   than the theme's behaviour, it is a one-line change in
   `pages-front/src/renderer.ts`'s `setHover`.
2. **The 6px backdrop blur** under the performer stat pill is not
   reproducible in a texture drawn over the cover, on either surface. Under
   F3.
3. **The tier hover glow** is not drawn on the carousel, and a tiered grid
   card's hover rim is not warmed. Under F1.
4. **`grid/src/settings.ts` reports Ascension from a card the grid does not
   draw**, the same defect F9 fixes here. Under F9.
5. **The focus-ring literals are in three other bundles.** Under F13.
6. **The favourite heart's pixel parity is unverified**, because the
   favourites row does not return a stable order. Under F8.

---

## The grid-fixes-2 merge

`git merge entity-pages` at 14a40fa, which carries grid-fixes-2's thirteen
findings across `grid/src`. Three files conflicted: `grid/src/plate.ts` (three
hunks), `grid/src/renderer.ts` (four) and `grid/dist`. Every hunk kept both
lanes' facts; the one place the two builds genuinely disagreed was measured
rather than picked.

### What was reconciled, hunk by hunk

**`plate.ts`, the declarations.** Both lanes added something at the same spot:
this lane's `BADGE_BRIGHT` (the untiered rim is the literal white
`--badge-color-bright`, not `--accent-bright`) and theirs' `bannerText` for the
diagnostics read-out. Both kept. `bakePlate` itself merged cleanly and now
reads `BADGE_BRIGHT` while taking their `hitsOut` parameter and their
roster-driven `pillsFor`.

**`plate.ts`, `drawPill`.** The same object, fixed twice, from opposite ends of
the card: this lane measured the untiered home card (fill 50,45,62 against the
DOM's 159,126,190) and theirs the Legendary grid card (pill interior 67 against
158). One comment now states both measurements and one implementation carries
the tier gradient fill, the ground shadow, and the shadow's change of technique
(cast by an opaque shape inside a clip that excludes the pill, because a canvas
shadow takes its source's alpha).

**The one real disagreement: where the glow chain is painted.** This lane put
the three-layer halo INSIDE the clip that excludes the pill, on the grounds
that a CSS outer box-shadow is never painted under its own border box; theirs
left it outside the clip, after the fill. With an opaque fill the two are
identical; with a translucent one they are not.

Built both ways on the merged source and measured on the same bronze card
(Aaliyah Hadid, `/performers?sortby=name&perPage=40`, 1440 dark), card-relative
against the DOM card's own four pill rects:

| | pill interior median | picture in the gaps | lift over the picture | edge band minus core |
|---|---|---|---|---|
| DOM | 123.3 | 99.8 | +23.5 | **-12.3** |
| clipped (this lane) | 113.2 | 71.5 | +41.7 | **+19.2** |
| unclipped (theirs) | 116.7 | 71.5 | +45.2 | **+22.4** |

The last column is the one that isolates the difference: walking inward from
the rim along each pill's middle row, the DOM's interior is 12.3 levels
BRIGHTER at the core than in the band 3 to 7px in, because nothing but its two
inset whites lights it from the edge. Both canvas builds are edge-heavy, and
the clipped one is 3.2 closer. The absolute median favours the unclipped one by
3.5, but that column is confounded by the whole canvas card being darker than
the DOM's, which grid-fixes-2's own finding 11 attributes to neighbouring cards'
halos and explicitly calls "not the pill's fill". The lift column agrees with
the profile.

**Kept: clipped.** `shots/pill-dom-clipped-unclipped.png` is the same strip
three times, DOM then clipped then unclipped.

**`renderer.ts`, `bakeThumb`.** Their silhouette recolour (finding 2) and this
lane's scrim removal are not in tension: the tint recolours a white placeholder
that has no picture to protect, and the scrim was dimming the ones that do.
Their signature (`img, silhouette`) with this lane's body, no gradient.

**`renderer.ts`, `plainHoverTex` and `bakeHoverFrame`.** This lane's, kept
whole; they left the hover rim alone deliberately.

**`renderer.ts`, `setHover`.** Both lanes added a line. It now calls
`syncHeart`, then their `syncCheck`, then this lane's rim swap.

**`renderer.ts`, the comment above `bakeSelectFrame`.** Theirs, which describes
the bake as it now is.

**`grid/src/settings.ts` was not touched**, so its Ascension read still comes
from a `.hon-battle-rank-badge` the WebGL grid does not draw. This lane's fix
for the same defect is in `pages-front`, and the grid's remains for its lane.

### Two things the merge broke that only showed up downstream

The shared plate gained two inputs in their lane: Stash's star precision, which
decides how a rating is quantised, and `refract.pcPills`, the customiser's
front-pill roster. Both are read by `bakePlate` through `readCardConfig`, and
`pages-front` honoured neither.

1. **The precision was never read on this page.** `setRatingPrecision` is
   called from `grid/src/index.ts` only, so the home card quantised every
   rating at the default full-star precision while this instance is on tenths.
   It now comes off the same `configuration { ui }` blob the page already
   fetches for the row order, so it costs no extra query.
2. **The front page's signature did not carry either field**, so a change to
   the roster or the precision would have served a stale texture. Appended
   after a separator, never inserted, the way theirs is, so the eighteen
   leading positions two build logs and a review quote still read the same:
   `tR--s-------------|t|rating,age,o,scenes`.

### Re-measured on the merged build

Everything below is this lane's own findings, measured again after the merge,
with the dev plugins put back and then removed.

| | before this lane | merged build | theme |
|---|---|---|---|
| F1 scene card hover, pixels changed | 0.00% | **1.73%** (987 of 1,063 in the rim ring) | 9.98% |
| F1 rim solve residual, top edge | n/a | **+0.1 / +0.3 / +0.1** | -0.3 / 0.0 / -0.4 |
| F2 performer card hover, pixels changed | 0.84% | **3.79%** (rim 1,102, heart 3,345) | 3.89% (rim 1,400, heart plus flip tab) |
| F3 home strip band, mean luminance | 81.2 | **129.0** | 124.5 |
| F3 mean absolute delta against the theme | 52.9 | **24.9** | |
| F3 picture above the strip | 9.5 | **9.1** | |
| F3 grid strip band, delta against the DOM | 50.9 | **23.8** | |
| F7 tag mark, brightest patch in the pill | 161,83,237 | **255,255,255** | 255,255,255 |
| F8 heart centre, hovered | 164,161,180 | **223.0, 222.4, 223.7** | 223.0, 222.6, 223.7 |
| their finding 11, pill interior median | 67 (their baseline) | **113.2** | 123.3 |

F2 is higher than the 1.93% first recorded against this lane's own earlier
commit, and the extra is the heart, not the merge: 1.93% predates the
`heartBox` fix, which took the drawn heart from 40 x 35 to its correct size.
The heat map of the merged card shows the change confined to the rim ring and
the heart's own corner, which is the theme's pattern minus the flip tab.

Three-row page, three loads on the merged build, identical every time: 449
nodes, 3 canvases, 24 hits, 0 DOM cards, rows 282.80 / 509.80 / 509.80, 0
horizontal overflow, 0 uncaught errors, 17 tabbables with none off screen.
Eleven rows, three loads: 8 canvases, fallbacks always [8, 9, 10], granted
orders always 0 through 7.

`tsc --noEmit` and `vite build` clean in `grid` and `pages-front`;
`grid-scenes` type-checks against the merged shared code and nothing there was
committed. `node --check refract.js` clean and `bash tools/lint/run.sh
refract.js` exit 0. The server's `configuration { ui }` still holds no preview
key and `frontPageContent` still has its three entries.
