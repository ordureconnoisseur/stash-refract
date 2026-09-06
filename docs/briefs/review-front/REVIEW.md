# Owned home page: review

Reviewed on the deployed 1.25.0 candidate (`C:\Users\ethork\.stash\plugins\refract\`,
build fingerprint `af8f76128f0d`; `DEPLOYED_FROM.txt` ends
`4cfc936  entity-pages (overseer, v1.25.0 FINAL CANDIDATE)`), served through the
auth proxy on :9998. Switch `refract.ownFrontPage`, body class
`refract-owned-front`, settings label "Owned home page (preview)". Probe port
9238, `PROBE_LANE=review-front`, with the write guard, the error capture and the
console capture on every run. Nothing in the repo changed except this file,
nothing was deployed, and the server's `configuration { ui }` read before and
after is identical key for key, with no `refract.ownFrontPage` on it.

The page here: `ui.frontPageContent` holds three entries, a `CustomFilter` on
`SCENES` sorted by date, a `CustomFilter` on `PERFORMERS` sorted by
`created_at`, and `SavedFilter` 12 (`fav`, performers). **Only scene and
performer rows exist on this instance**, so no row of a type the bundle does not
draw appears unless one is added; section 4 says how I made one.

---

## 1. Verdict

Yes, this is safe to offer as a preview: over six mounts, five cold loads and
five route round trips it produced the same 439-node document, the same three
canvases and the same card signature every time, it leaks no nodes and no WebGL
contexts, it never wrote to the server, it falls back per row with a logged
reason for every condition I could force, and on the measurement CLAUDE.md's
OPEN ISSUE is about it turns a 147ms scroll frame into a 2.8ms one. What would
embarrass the author first is that **a scene card on this page does not react to
the pointer at all** - hovering one changes exactly zero pixels, where the
theme's warms the rim and starts the preview - and next to it that **the
performer card's stat strip is not the theme's strip**: the rim flips from white
to accent, the glass fill becomes an opaque dark chip, and the bottom sixth of
every performer thumbnail is dimmed by up to 97 luminance points the theme does
not dim. The third thing is quieter and worse if it lands on a busy library:
past eight canvas rows the page stops being deterministic and can render a
performer row as a 68px stub.

---

## 2. Findings, ranked by how often a user meets them

### F1. A scene card has no hover state at all. (build)

1440, dark, switch on, row 1. Move a real pointer (CDP
`Input.dispatchMouseEvent`) onto the first visible scene card and hold it there
2.5 seconds.

- **What happened.** `.refract-front-hit:hover` matches, and the card's pixels
  are byte-identical to the un-hovered frame: mean absolute difference 0.00 over
  the whole card, 0.00% of pixels changed. No preview, no rim, no lift, no
  scrubber; the row holds 0 `<video>` elements.
- **The theme, same card, same pointer.** 8.43% of the card's pixels change,
  mean absolute difference 4.25, and the row holds 75 `<video>` elements and 525
  preview/scrubber nodes.
- **What should happen.** DESIGN_SYSTEM 6.1: "Hover does three things and only
  three: lift 2px, warm the rim, tilt if enabled." This card does none of them.
  The hover *preview video* is a documented gap (build log, Phase 4 item 3) and
  is a large piece of work; **the rim warm is neither documented nor expensive**,
  and it is the part that tells a user the card is a target at all.

### F2. A performer card warms no rim on hover either. (build)

Same method, row 2, first visible card.

| | changed pixels | bounding box of the change |
|---|---|---|
| theme | 3.78% | (17,433)-(296,852), the whole card |
| owned | 0.84% | (240,459)-(280,494), the heart alone |

Sampled rim pixels, theme: left rim `70,75,79` at rest to `75,71,94` hovered,
top rim `111,107,123` to `117,101,140` - it warms toward the accent. Owned:
identical to the byte at rest and hovered. Same 6.1 rule as F1.

The heart itself is correct and is the build log's own correction: hidden on an
unfavourited card at rest, revealed on hover, and on a favourited card hidden at
rest with the twinkle particles carrying the state, which is what
HIDDEN_INVENTORY records the theme doing in playing-card mode. The particles
animate (three frames 420ms apart, all different).

### F3. The performer stat strip is a different object from the theme's. (design ruling, then build; shared code)

1440, dark, both builds, same performer (`/performers/1760`), same settings
(`refract-perf-layout-card`, `refract-flourish-tiers`, purple accent). Measured
from rendered pixels and from `getComputedStyle` on the theme's card.

| | theme | owned |
|---|---|---|
| pill rim | `2px solid rgba(255,255,255,.95)`, sampled `247,245,250` | sampled `188,126,250` / `219,184,253`, the accent |
| pill fill | `linear-gradient(135deg, rgba(168,85,247,.42), rgba(168,85,247,.22))` over `backdrop-filter: blur(6px)`; sampled `159,126,190`, the same luminance as the picture beside it | sampled `50,45,62`, about 30 luminance points *below* its own surroundings |
| the picture behind the strip | untouched | dimmed |

The dimming is the part to look at first. Sampling the same card-relative point
in both builds, the two images are identical down to y=340 (deltas of -1.3, -0.7
and +0.3 luminance at y=150, 250 and 340) and then diverge: -39 at the country
line, -65 across the strip, -78 at the card's bottom edge, and up to -97 on a
second card. The canvas bakes a scrim over the bottom sixth of every performer
thumbnail that the theme's card does not have.

On a light image the difference is not subtle: side by side the theme's strip
reads as light frosted glass with the artwork visible through it, and the owned
one reads as a black bar with purple rings on it.

- **Rule.** P1, "the image is the subject... if a control is more colourful than
  the thumbnail next to it, the control is wrong", plus the plain parity
  requirement that the same settings give the same card.
- **Note for the fix lane.** The canvas version is *more legible*: the theme's
  own labels ("RATING", "O COUNT") nearly vanish against a light pill and the
  canvas's read cleanly. So this may want a ruling rather than a straight
  revert - but a ruling applied to both, not a divergence.
- **Shared.** The plate comes from `grid/src/plate.ts`, so the WebGL performer
  grid carries the same strip. The build log's own
  `shots/performer-card-theme-vs-owned.png` shows this difference and the log
  does not mention it.

The plate's older `"0"`-for-`"-"` defect (build log, "For the overseer") is
**fixed** in the deployed build: a performer with no scenes draws `SCENES -` on
both.

### F4. Past eight canvas rows the page is non-deterministic, and can leave a row as a 68px stub. (build)

Stash's front-page customiser lets a user add rows freely; nine or more is an
ordinary configuration. I appended eight `CustomFilter` rows to
`frontPageContent` **in the browser only** (a prescript rewriting the
configuration query's response; nothing written) for eleven rows total, and
loaded the page five times at 1440x1520.

| load | canvases | rows that fell back to Stash's carousel | anomalous heights |
|---|---|---|---|
| 1 | 9 | 5, 6 | row 3 at 509.11 |
| 2 | 9 | 5, 6 | row 3 at 509.11 |
| 3 | 8 | 4, 5, 6 | **row 4 at 67.8** |
| 4 | 7 | 0, 1, 2, 3 | row 11 at 500 |
| 5 | 8 | 0, 2, 4 | **row 4 at 67.8** |

Three separate problems:

1. **The cap is `MAX_CONTEXTS = 8`** (`const Tb=8; function Eb(){return Ht<Tb}`
   in the bundle) **and nine contexts were created** on two of five loads. The
   gate is read at render and the counter increments at mount, so a ninth slips
   through the race.
2. **The rows that fall back are not the ones past the cap.** They land in the
   middle, in a different place each load, so a Stash carousel appears between
   two canvas rows at an arbitrary index and moves on reload.
3. **A row can come up 67.8px tall** instead of 509.8, twice in five loads at
   1440x1520 (not reproduced at 1440x2600, which is consistent with
   `content-visibility: auto` deciding which rows are offscreen). That is a
   visibly broken row, not a fallback.

The read-out lies while it happens: with eleven rows `__refractFrontGates()`
gives `"no WebGL context budget left on this page"` as the live reason for
**every** row, including the nine that drew. On three rows the diagnostics are
exemplary; past the cap they stop being usable.

### F5. Keyboard focus is destroyed every time the carousel advances. (build)

1440, `PROBE_KEYBOARD=1`. Focus the first visible card (`.refract-front-hit`,
`/scenes/199126`), press Right.

- **What happened.** The row advances three cards correctly and the focused
  anchor is removed from the document: `isConnected` false,
  `document.activeElement` is `<body>`. A second Right then does nothing,
  because the handler is focus-scoped (hovering the row and pressing Right also
  does nothing). Re-focusing by hand and pressing Left worked and that time kept
  focus.
- **The theme, same keys, same card.** `isConnected` true,
  `document.activeElement` still the same anchor, track moved 990px.
- **What should happen.** The arrow keys are the row's own control; a keyboard
  user should be able to press Right twice.

`Enter` on a focused card navigates client-side correctly (`/scenes/199126`,
navigation entries still 1).

### F6. Nine of a row's twenty-eight focusable anchors are off screen. (build)

Row 1 at 1440 holds 28 tabbable elements and 9 have their whole box outside the
viewport (cards at x = -313, -304, -130). Tab reaches them with no
scroll-into-view and no ring on screen, so the tab order contains dead stops.

Context, because it matters for the ranking: **the theme's row holds 3,750
tabbable elements, 432 of them off screen.** The owned page is a 130x
improvement and is the first version of this page a keyboard user could get
through at all. But nine dead stops out of twenty-eight is now a quarter of the
budget rather than a rounding error.

### F7. The scene card's tag-count icon is the wrong colour and the wrong shape. (build)

Row 1, first card, 1440. The pill's fill, rim, glow and the number's ink all
match the theme to the pixel. The mark inside does not:

| | sampled |
|---|---|
| theme | `255,255,255`, a tag silhouette with its hole, 8.56px |
| owned | `161,83,237`, the accent, a different silhouette with no hole |

Everything else on the scene card that I could measure matches, including the
`background-clip: text` title gradient (left third `242,240,240` against
`243,242,241`; right third `203,163,243` against `206,169,244`), the duration
text, the studio logo, the performer avatar row, and the card's rim and shadow.

### F8. The not-favourite heart is an outline where the theme draws a solid. (build)

On hover the theme paints a filled light-grey heart with a drop shadow (centre
sampled `223,222,224`); the canvas paints a hairline outline with no fill
(centre `164,161,180`, the picture showing through). The canvas heart is also
48.4px against the theme's 50.4 and sits 6.6px right and 1px lower relative to
the card. Both clear the 44px touch floor.

### F9. The gate's own honesty is switched off for Ascension on this page. (build)

The bundle's `xu()` adds `"Ascension's rank badge and score"` to the not-drawn
console list only when the config says `ascension`, and that reads the body class
`refract-has-ascension`, which `refract.js` sets only on finding
`.performer-card .hon-battle-rank-badge`. The owned page renders no performer
cards, so the class is never set:

- theme home page body class ends `... refract-cb-tray-off refract-has-ascension`
- owned home page body class ends `... refract-owned-front refract-cb-tray-off`

and the mount log reads `not drawn yet: the scene card hover preview video and
its scrubber; the performer hover popup on a scene card; the names are on the
links; the performer card's flip tab`, with no Ascension line, on an instance
where Ascension is installed and the theme's page draws its badge. The one line
that would tell that user what they lost is suppressed by the same absence that
causes the loss. No CSS in `css/*.css` gates on the class and the settings page
sets it from its own preview cards, so I found no second consequence.

### F10. At phone width the performer card is 56px wider than the theme's. (design; documented)

390x844, both builds. Documented in the build log, Phase 4 item 1, and worth
restating with the consequence rather than the number:

| | theme | owned |
|---|---|---|
| performer card | 224.00 x 338.09 | 280.00 x 419.00 |
| performer row height | 406.19 | 490.19 |
| peek of the next card in a 366px row | 132px | 76px |
| page height | 1,323 | 1,497 |

A performer row now takes 490px of an 844px phone viewport, so a phone shows
about one and a half rows. The build log is right that 224 is an accident of
slick's shrink-to-fit rather than a number anyone chose; the answer is a mobile
pass, not a copy of 224.

### F11. The scene row is 6.13px taller than the theme's, at every width. (documented)

282.80 against 276.67 at 1440, 968 and 807; 263.19 against 257.06 at 600 and
390. Build log, Phase 4 item 2, and its explanation (slick clips its own slide
six pixels short of the card plus its margins) holds up here.

### F12. `prefers-reduced-transparency` is not read anywhere in the bundle. (document, or design)

P5 asks for a defined behaviour in five conditions and the bundle reads only
`prefers-reduced-motion`. Measured with the media feature emulated from before
first paint: the signature is unchanged (`tR--s-------------`) and three
canvases draw. In fairness the theme's front page does not change either - the
card is already `backdrop-filter: none` and the stat pills keep `blur(6px)`
under the query - so the behaviour is equivalent by accident. P5's point is that
"nobody checked" is not an answer; one line in the build log makes it one.

### F13. The bundle's own focus ring is dead code, and is off-palette. (build, cosmetic)

`pages-front/dist/refract-front.css` sets
`.refract-front-hit:focus-visible { outline: 2px solid rgba(255,255,255,.85) }`
and `.refract-front-fav:focus-visible { outline: 2px solid rgba(255,120,150,.9) }`.
The computed outline on a focused card is `rgb(192,132,252) solid 2px`, the
purple accent, from a theme rule that outranks both, so the ring on screen is
right and the bundle's literals never run. They still breach 3.1 rule 1 ("never
write a raw accent hex outside the preset block") and would ship a white ring
and a pink one the day the theme rule moves. The same two literals are in
`grid`, `grid-scenes` and `grid-entities`, so this is one shared decision, not
four.

---

## 3. What passed, so the fix lane need not re-verify it

**Determinism and lifetime.** Five cold loads: 439 document nodes, 3 canvases,
24 hit anchors, rows at 282.80 / 509.80 / 509.80, signature
`tR--s-------------`, zero errors, every time. Five leave-and-return trips
through `/scenes`: 481 nodes on every return, 3 canvases, 3 rows, 24 hits, 0 DOM
cards, and no orphaned `.refract-front-hit` or `.refract-front-canvas` after
leaving. The theme's own page wandered between 27,050 and 27,341 nodes over the
same five returns.

**Controls.** Next and previous step three cards at 1440, two at 968 and 807,
one at 600 and 390, matching Stash's responsive table and the theme's step.
Infinite wrap works (eight next clicks from index 0 land on index 24 of 25; one
previous then gives index 21). Pointer drag snaps: a 340px drag advanced one
card, `.refract-front-dragging` was set during it and cleared after, and the
drag did not fire the card's link. Horizontal wheel and shift-plus-vertical
wheel scroll the row and leave `scrollY` at 0; plain vertical wheel scrolls the
page and leaves the row alone.

**The progress bar is the theme's, to the pixel.** `.stash-carousel-fill`
measured 28.3125 -> 177 -> 1416 px in *both* builds at rest, after one arrow
click and after eight.

**Navigation.** Clicking a card with a real pointer goes to `/scenes/199126`
client-side (navigation entries stay at 1). The see-all chevron is Stash's own
node, keeps Stash's href
(`/performers?sortby=created_at&sortdir=desc&perPage=25`, and the saved-filter
row's carries its full criterion string), navigates client-side, and
`history.back()` rebuilds the page. Sub-links work: the studio logo links to
`/studios/206` with the studio name on `title` and `aria-label`, each performer
avatar links to its performer with the name on both.

**Row fallbacks.** Every one I could force returned Stash's own row with the
reason logged: light mode (`falling back to the theme front page: light mode`,
0 canvases, 270 DOM cards, `refract-owned-front` never applied), the setting
off, a row type the bundle does not draw (I injected a `STUDIOS` CustomFilter
and a `TAGS` saved filter into the configuration response: both logged `row type
not drawn yet`, rendered Stash's cards, canvas count stayed at 3), and the
Classic scene card (`classic scene card style`, that row alone dropping to
Stash's 75 cards while the other two kept their canvases, then recovering).

**Empty rows.** I forced a `GROUPS` row's query response to `count: 0`. Stash's
own `count === 0` hide removed it and the bundle stayed out of the way: eleven
configured rows rendered as five.

**Modes.** Lite draws, signature `tRl-s-------------`. Reduced motion draws,
signature `tR-ms-------------`, with the media query emulated from before first
paint rather than toggled afterwards.

**The customiser reaches the rows, both ways.** In a separate run I made three
real changes through Settings > Interface > Refract with a real pointer - Title,
Performers and Duration off, via the preview card's hit regions and their chips -
confirmed `refract.scHideTitle`, `refract.scHidePerformers` and
`refract.scHideDuration` all moved to `"1"` and the body classes appeared, then
navigated home: signature `tR--s-----i-rp----` and a drawn card with no title,
no performer circles and no duration, tag pill intact. A fourth change (flourish
Extravagant to Minimal) gave `-R--s-------------`. Separately, flipping
`refract-minimal-cards` off *while on the home page* took the scene row to
Stash's 75 cards within 1.6 seconds with `rendered` and `live` agreeing, and
restoring it brought the canvas back, so the `RowSwitch` poll fix recorded in
the build log holds in the deployed build.

**Two switches at once.** With `refract.ownFrontPage` and
`refract.webglSceneGrid` both on, home / `/scenes` / home twice: 3 canvases on
home and 1 on `/scenes` every time, 469 nodes on every return, no context leak.

**Sparse entity.** With the first performer's image, country, gender, rating and
counts blanked in the response, the card draws the name banner alone. The
theme's card draws the name *plus a broken-image glyph with the alt text
spilling out of the card*; the owned one is the better empty state and satisfies
6.22 rule 1 (the disambiguating field is promoted, no repeated silhouette).

**Layout.** No horizontal overflow at 1440, 968, 807, 600 or 390 in either
build. Scene card 320.00 x 192.00 against the theme's 320.00 x 191.95; performer
card 280.00 x 419.00 against 280.00 x 420.41; both within 2px. Heading, see-all
and arrow boxes match the theme at every width.

**Voice.** The favourite button reads "Add Violet Dawn to favourites" and
"Remove Summer Cline from favourites" - British, sentence case, a plain verb, no
em dashes, no emoji. The console reasons read the same way.

**Selection.** Neither build has a selection mode on this surface (0 checkboxes,
no selection class), so there was nothing to break.

**Frame cost on the deployed build**, 1440x1000, headless, dpr 1, 240 timed
frames per pass, the same script driving both builds:

| | theme | owned |
|---|---|---|
| page scroll, mean frame | 147.03 ms | **2.78 ms** |
| page scroll, median | 145.30 | **2.80** |
| page scroll, 95th | 187.20 | **3.00** |
| page scroll, worst | 241.80 | **3.10** |
| page scroll, frames over 33ms | 240 of 240 | **0 of 240** |
| performer carousel, mean | 146.03 | **4.27** |
| performer carousel, worst | 547.30 | **37.90** |
| performer carousel, over 33ms | 240 | **3** |
| scene carousel, mean | 178.19 | **6.13** |
| scene carousel, 95th | 508.60 | **37.80** |
| scene carousel, worst | 595.30 | **57.40** |
| scene carousel, over 33ms | 240 | **13** |

Document nodes 28,007 against 444.

**Errors.** Zero uncaught errors on the home page in every run, in both builds.
The errors that do appear (`data.data.findScene.performers is not iterable` at
`javascript:898`, `insertBefore ... is not a child of this node` at
`javascript:12874`, `ScenePlayer-2nlSzi3Q.js:25`) appear identically with the
switch **off**, on `/scenes` and on a scene page, so they are pre-existing and
not this lane's.

---

## 4. What I could not exercise

- **A genuinely empty row of a type the bundle draws.** This library has no
  entity type with zero rows (galleries 6,421, images 393,984, studios 2,401,
  tags 2,059, groups 1), so the empty-row path was reached by forcing a
  `findGroups` response to zero rather than by configuration.
- **A row type the bundle does not draw, without adding one.** As stated at the
  top, `ui.frontPageContent` here is scenes, performers and a performers saved
  filter, so studios, tags, groups, galleries and images rows do not occur. I
  injected two into the configuration *response* in the browser to exercise the
  gate; the row types themselves were never on this instance.
- **The owned page in light mode**, because it deliberately falls back there.
  None of the canvas's own colour was checked against a light ground.
- **The other seven accents.** Only `refract-purple` is configured and the
  bundle bakes its textures from the resolved accent, so seven eighths of P2's
  surface is untested here. The accent is read from a token rather than written
  literally in the drawing code, so I have no reason to suspect it; I simply did
  not see it.
- **A touchscreen.** `touch-action: pan-y` is set on the list and mouse drag
  behaves, but no touch events were dispatched, so the drag-versus-page-scroll
  contest on a real phone is unverified.
- **The Classic performer card fallback through its own setting.** I reached it
  by flipping `refract-perf-layout-card` mid-session; the settings control for
  it sits in a tile I did not drive. The Classic *scene* card fallback was
  exercised the same way.
- **`refract.pcCountryMode` as a flag.** The build log's note holds: refract.js
  re-applies the stored preference within a second, so a probe that flips the
  class watches it be put back. Country is drawn as a name here and that is what
  I checked.
- **Nine or more rows as a real configuration.** F4's evidence comes from an
  injected `frontPageContent`; I did not write one to the server. The gate, the
  contexts and the geometry are the page's own, but a real eleven-row instance
  might differ in ways an injected one does not.
