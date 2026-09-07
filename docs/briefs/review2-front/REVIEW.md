# Owned home page: review, round 2

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\` (`refract.js` fingerprint
`d6c1ea5fd22f`, byte-identical to tree `8f08057` with `\r` stripped;
`DEPLOYED_FROM.txt` ends
`FULL TREE  8f08057  entity-pages (overseer, v1.25.0 candidate after fix round 1)`),
served through the auth proxy on :9998. Switch `refract.ownFrontPage`, body
class `refract-owned-front`, route `/`. Probe port 9247,
`PROBE_LANE=review2-front`, every run carrying `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js` and exactly one seed
(`pre-ownFrontPage-on.js` / `-off.js`). Round 1:
`docs/briefs/review-front/REVIEW.md`. Fix lane:
`docs/briefs/front-fixes/BUILD_LOG.md`, including its grid-fixes-2 merge
section.

My probe copy gained `PROBE_SETUP`, `PROBE_SHOT_PRE`, `PROBE_HOVER` (a real
`Input.dispatchMouseEvent` pointer move, with a `js:` form so it can hover the
element the setup picked rather than an index into a document-wide query),
`PROBE_CLICK`, `PROBE_DRAG` and `PROBE_MEDIA`, and arrow keys in `PROBE_KEYS`.
Every hover, click, drag and key below is a real input event.

Nothing in the repo changed except this file, nothing was deployed, and the
server's `configuration { ui }` read after the last run holds 53 `refract.*`
keys, none of them an `own*` or `webgl*` preview key, with `frontPageContent`
still at three entries and `ratingSystemOptions` still
`{starPrecision: tenth, type: stars}`.

---

## 1. Verdict

**Not yet safe as the default, and the reason is one line of code**: on every
scene card the studio logo and every performer avatar navigate to
`/http://localhost:9998/studios/182` rather than `/studios/182`, and the app
renders a completely blank document there. As a **preview** it is in far
better shape than round 1: nine of the thirteen findings are closed on
independent measurement, one is closed on colour and reopened on geometry,
three were handed back as documented decisions and are still exactly what the
log says they are, and the page is byte-deterministic over five cold loads and
three route round trips with zero uncaught errors. What would embarrass the
author first is those dead links, because they are the one thing Stash could
do before and cannot do after; then that a `prefers-reduced-motion` user
cannot tell a favourite performer from any other card at all; then that the
performer stat strip draws one badge step larger than the card it is copying,
so the pills are 44px tall against the theme's 36 and the gaps between them
collapse from 18px to 6.

---

## 2. Re-verification of round 1

Nine closed, one closed on the fault reported and reopened on a different
fault in the same object, three still open as documented decisions, none
regressed elsewhere. My numbers, measured by round 1's own steps.

| R1 | Subject | State | What I measured |
|---|---|---|---|
| F1 | Scene card has no hover state | **Closed** | Real pointer held 2.5s on the first visible card, rest and hover captured from ONE document: 1.74% of the card's pixels change (1,071 of 61,440), **1,023 of them inside the 3px rim ring**. Rim solve: rest is `rgba(255,255,255,.12)` over backdrop B, so predicted hover is `rgba(168,85,247,.28)` over the same B. Top edge measured `179,181,213` against predicted `179.1,180.4,213.5`, residual `-0.1/+0.6/-0.5`; two more points on the same edge residual `≤0.6` per channel. No lift: the card's rect is identical before and after. |
| F1b | The lane's premise that the theme does not lift either | **Verified independently** | I hovered the theme's own slider cards. Scene card: `transform` `none` → `none`, `box-shadow` `rgba(0,0,0,.25) 0 4px 24px` unchanged, `border-color` `rgba(255,255,255,.12)` → **`rgba(168,85,247,.28)`**. Performer card: the same three readings. On this surface the theme's hover is the rim and nothing else, so matching it is parity and 6.1's "lift 2px" is not what the page being copied does. |
| F2 | Performer card warms no rim | **Closed** | 3.92% of the card's pixels change (4,598 of 117,320), 1,165 in the rim ring and the remainder the heart. Theme, same card, same pointer: 3.89%. Rim solve residual `≤0.6` per channel on three points of the top edge. |
| F3 | Stat strip is a different object | **Closed on colour, reopened on geometry (new finding N2)** | Same performer (1760), same settings, card-relative. Card row 340: theme 104.7, owned 102.3 (was 84.5). Row 400: theme 147.6, owned 139.0 (was 59.9). Strip band rows 330-418: theme mean luminance 125.4, owned **129.0** (was 81.2). Picture above the strip, rows 0-320: mean absolute row delta **2.3**. The baked scrim is gone, the rim is white and the fill reads as frosted glass over the artwork in both. Side by side the two strips are now the same object. What is NOT the same is its size: see N2. |
| F4 | Non-deterministic past eight rows, 68px stub | **Closed** | Eleven rows injected read-only into the configuration response, eleven loads at 1440x1520. Every load: **8 canvases, fallbacks always rows 8, 9 and 10**, live reason `past the page limit of 8 canvas rows` on exactly those three and nothing on the eight that drew, granted order always 0-7, no empty strip at any point, 0 uncaught errors. Row 11's 500px did not occur in my runs, and per the prompt it is `contain-intrinsic-size` and not a finding. One residual, below the bar for a finding: on 2 of 11 loads the saved-filter row was still Stash's carousel at the 5s mark and had swapped to a canvas by 11s, so a slow row visibly changes form after first paint. |
| F5 | Arrow keys destroy focus | **Closed** | Focus the first visible card, two real `ArrowRight`s: focus lands on `/scenes/199120`, the seventh item, at x=17 **inside the strip**, `:focus-visible` matches, ring `rgb(192,132,252) solid 2px` at 2px offset. Four Rights and a Left: focus on a card at x=1007, still visible, still ringed. `Enter` on a focused card opens the scene. |
| F6 | Nine of 28 tab stops off screen | **Closed** | Row 0 at 1440: **18 tabbable elements, 0 with their box outside the strip or the viewport**. At 968/807/600/390: 13/12/9/8, **0 off screen at every width**. The theme's same row: 696 tabbables, 664 off screen. The 24 zero-size tabbables the whole document reports are the nav drawer and donate buttons, present with the switch off. |
| F7 | Tag mark wrong colour and shape | **Closed for the tag mark** | Card 199126's tag pill, both builds, same crop: brightest ink `255,255,255` in both, 39 ink pixels over luminance 200 against 40, and the silhouette is the same tag with the same punched eyelet. The scene card's o-count mark still could not be exercised (no scene in row 0 has an o count). The performer stat pill's o mark is a separate object and is still wrong: N4. |
| F8 | Not-favourite heart is an outline | **Closed** | Hovered, over backdrops that agree to 0.1 (`160.2,155.4,185.4` owned against `160.3,155.5,185.4` theme): heart centre 5x5 mean **`223.0, 222.4, 223.7`** against the theme's **`223.0, 222.5, 223.7`**. At rest both show the photograph through. |
| F9 | Ascension line suppressed | **Closed** | Full mount log, captured without the 160-character truncation: `not drawn yet: Ascension's rank badge and score; the scene card hover preview video and its scrubber; the performer hover popup on a scene card; the names are on the links; the performer card's flip tab`. Residual for the ledger, not a fix: `__refractFrontGates().config.ascension` still reads `false` on an instance where Ascension is installed and enabled, so the read-out and the log now say opposite things about the same fact. |
| F10 | Performer card 56px wider at 390 | **Open, by the lane's documented decision** | 390x844: owned card 280 x 419, row 490.19; theme 224 x 338, row 406.19. Unchanged. A mobile pass, not a copy of 224, remains the answer. |
| F11 | Scene row 6.13px taller | **Open, documented** | 282.80 against 276.67 at 1440, 968 and 807; 263.19 against 257.06 at 600 and 390. Unchanged. |
| F12 | `prefers-reduced-transparency` not read | **Open, now documented rather than unknown** | Emulated from before first paint: signature `tR--s-------------|t|rating,age,o,scenes`, unchanged, three canvases, 0 errors. `prefers-reduced-motion` does change it, to `tR-ms-...`. The build log now states the equivalence and why, which is what P5 asks for. |
| F13 | Focus ring dead code, off palette | **Closed** | Card, studio link and performer avatar all compute `rgb(192,132,252) solid 2px` at 2px offset, and `:focus-visible` matches on each. One rule, the house ring, no raw literal on this surface. |

---

## 3. New findings, ranked by how often a user meets them

### N1. The studio logo and every performer avatar on a scene card go to a blank page. (build)

1440, dark, switch on, row 0, first visible card. Move a real pointer onto the
studio logo at (263, 191) and click.

- **What happened.** `location.href` becomes
  `http://localhost:9998/http://localhost:9998/studios/182`,
  `location.pathname` becomes `/http://localhost:9998/studios/182`,
  `document.title` is the bare `"Stash"`, `document.body.innerText` is the
  **empty string** and the page holds zero cards. No error, no message, no way
  forward but the browser's Back button. A performer avatar at (39, 304) does
  the same thing: `/http://localhost:9998/performers/702`.
- **The theme, same card, same coordinates.** `/studios/182/scenes?sortby=date`,
  title `Blacks on Blondes | Studios | Stash`, 40 cards, the studio's own
  heading rendered.
- **The cause, and it is two characters.** `pages-front/src/row.ts` lines 556
  and 568: the link is built with `a.href = '/studios/' + item.studio.id` and
  then handled with `this.onCardClick(e, a.href)`. The `href` **IDL property**
  returns the resolved absolute URL, not the attribute, so `onCardClick` pushes
  `http://localhost:9998/studios/182` into the router, which treats a string
  with no leading slash as relative. The card hit itself passes `item.href`, a
  plain path, which is why clicking the card works and clicking the two links
  on it does not. `a.getAttribute('href')`, or the same literal the href was
  built from, fixes both.
- **Why it survived round 1.** Round 1 verified these links by reading their
  `href`, `title` and `aria-label`, which are all correct. Only the click is
  broken. Ctrl-click and middle-click are also correct, because `onCardClick`
  hands modified clicks back to the browser and the browser uses the real
  attribute: so the same element opens the right page in a new tab and a blank
  one in this tab.
- **Rule.** P6, "Nothing Stash could do before a redesign may become
  impossible after it", and 6.22: a dead end with no text on it is not a state
  the theme is allowed to render.
- **Scope.** `grep` finds the pattern at exactly those two sites and nowhere in
  `grid`, `grid-scenes` or `grid-entities`, so it is this bundle's alone.

### N2. The performer stat strip draws one badge step larger than the card it is copying. (build)

1440, dark, performer 1760 in row 1, first visible card, same settings in both
builds. Pill rims located from the rendered pixels by their white ring; the
theme's numbers also read off the live DOM.

| | theme | owned |
|---|---|---|
| `--pc-badge-scale` on the live card | **0.85** | n/a (the canvas runs its own fit) |
| pill box | 50.5 x **36.2** | 60 x **44** |
| pill label | 7.14px / 700 | 8.4px (`LABEL_SIZE` 0.6rem at scale 1) |
| pill value | 13.09px / 900 | 15.4px (`VALUE_SIZE` 1.1rem at scale 1) |
| rims, card-relative x | 9-58, 75-128, 146-202, 220-270 | 8-67, 74-130, 136-204, 211-271 |
| gaps between pills | 17, 18, 18 | 7, 6, 7 |

`36.2 / 42.6` is 0.85 and `44 / 42.6` is 1.0, so the two builds are resolving
different rungs of the same `BADGE_STEPS` ladder for the same card. The DOM's
ladder does move on this page (performer 1758 in the same row reads
`--pc-badge-scale: 1`, pill 58.7 x 41.9, label 8.4px, value 15.4px), so this is
not the ladder being absent from one side; it is `plate.ts`'s `widthAt` fit
loop, which measures four `ctx.measureText` widths plus a fixed `PILL_GAP` of
0.4rem, accepting scale 1 where refract.js's own fit of a real flex row with
its real padding and gaps does not.

- **What it looks like.** The owned strip is a crowded row of chunky pills; the
  theme's is four smaller pills with air between them. `shots/` in the fix
  lane's own `performer-strip-theme-before-after.png` shows the colour fixed
  and the size difference already present.
- **What should happen.** The same card, same settings, same strip.
- **Rule.** The parity contract this surface is built on, and 10.3's "every
  size comes from the type scale" applied across two implementations of one
  card: two label sizes for one element is one too many.
- **Shared.** The fit loop is `grid/src/plate.ts`, so the WebGL performer grid
  draws the same strip. I did not measure it there.
- **Note.** The fit loop was not touched by the fix round, so this probably
  predates it; round 1 measured the strip's colour and luminance and not its
  geometry.

### N3. The performer name and the gender glyph lose their dark keyline on a light thumbnail. (build)

1440, dark, row 1, the card at x=597 (Carly Kiss), whose thumbnail is
near-white behind the name. Same photograph in both builds.

| | theme | owned |
|---|---|---|
| darkest pixel inside the name's box | **78** | **160** |
| ink (brightest 8%) | `255,255,255` | `255,255,255` |
| contrast, ink to the darkest pixel under it | **3.27:1** | **1.73:1** |
| the picture beside the name | `190,189,202` | `190,189,203` |
| contrast, ink to that picture | 1.85:1 | 1.85:1 |

White on a 1.85:1 photograph is illegible on its own; the keyline is what makes
it readable, and the canvas has none. Three cards in the same row whose
thumbnails are dark measure darkest 25, 16 and 70 on the owned build against
the theme's 51, 32 and 75, so the fault only shows where the picture supplies
no darkness of its own, which is exactly when it matters.

- **The likely mechanism, stated as a hypothesis.** The DOM's
  `.refract-pc-name-text` carries
  `filter: drop-shadow(rgba(0,0,0,.95) 0 1px 2px) drop-shadow(#fff 0 0 2px)
  drop-shadow(#fff 0 0 6px) drop-shadow(rgba(168,85,247,.6) 0 0 14px)`, and a
  CSS filter **chain** feeds each stage the previous stage's output, so the
  white glow surrounds the already-black-keylined glyph. `plate.ts` reproduces
  the four passes as four `fillText` calls with four `shadowColor`s, which
  **overpaint**: the white 2px shadow of pass 2 is drawn on top of the black
  2px shadow of pass 1 and covers it. The same four-pass structure is used for
  the gender glyph immediately above, and the glyph reads soft in the same
  crop.
- **Rule.** 3.1 rule 4: "text on imagery keeps its own light ink plus a dark
  text-shadow... The tell is the shadow: text on a photograph needs one." The
  intent is in the code; the pixels do not have it.
- **Not affected.** The country caption is a single pass with
  `rgba(0,0,0,0.9)` and reads correctly in both.

### N4. The performer stat pill's marks are hand-drawn approximations of the card's own glyphs. (build; the same decision F7 already reversed on the scene card)

1440, dark, performer 1760, both builds, the strip at 5x and 6x.

| pill | theme | owned |
|---|---|---|
| Rating | Font Awesome `star`, viewBox `0 0 576 512`, drawn 13.1px square, solid | a thin 5-point polygon at `VALUE_SIZE * 0.62`, about 9.5px |
| Age | a calendar, viewBox `0 0 448 512` | a wedge that is not a calendar |
| O Count | a **three-droplet cluster**, a custom `0 0 36 36` mark | **one teardrop** |
| Scenes | a play triangle, viewBox `0 0 512 512` | a play triangle |

Every one of the theme's four is an SVG path with a `d` string sitting in the
DOM; three of the canvas's four are polygons and beziers written by hand in
`drawIcon`. The comment above `drawIcon` gives the reason as "the platform
substitutes a colour emoji for several of these and a colour emoji ignores
fillStyle", which is true of emoji and not of paths, and the fix round proved
it: F7 replaced the scene card's tag and o marks with `TAG_ICON_SVG` and
`O_ICON_SVG` lifted verbatim, and they now match to the pixel. So on one page,
one card says the o count with Stash's mark and the card beside it says it with
a different shape.

- **Rule.** 6.12, one noun one mark, and the plain parity requirement. The fix
  is the one already written: hand the plate the same path constants.

### N5. Under `prefers-reduced-motion` a favourited performer card carries no favourite mark at all. (build)

1440, dark, row 2 (the `fav` saved filter, so every card in it is a favourite),
`prefers-reduced-motion=reduce` emulated from before first paint.

- **What happened.** Zero heart particles on any card, and no heart at rest
  (the heart is a hover state by design). Three cards checked across two loads
  (Violet Myers, Asteria Jade, Alice Otsu, plus Kaitlyn Katsaros on an earlier
  load): nothing on the card says these performers are favourites.
  `shots` equivalent: my `own-rm-3cards.png`.
- **The theme, same media feature, same row.** The pink particles are still
  there, static. Counting particle-coloured pixels over one card: theme 1,865
  under reduced motion against 18,657 without; owned 176 (noise from skin
  tones) against 4,022.
- **What should happen.** P5 allows an effect to disappear. It does not allow
  the **fact** to disappear: the twinkles are not decoration here, they are the
  only resting indicator of favourite state, so removing them removes the
  state. Either keep them static, as `03_cards.css` does, or show the heart at
  rest under the query.
- **Ledger.** `LEDGER.md` already carries this for the performer grid
  ("Performer grid drops the favourite vignette under reduced motion where
  `03_cards.css` keeps it static... Decide one answer"). It is true on the home
  page too, and that row should say so.

### N6. A mouse drag on a row starts a native link drag instead of scrolling the row. (build)

1440, dark, press at (700, 252) on row 0, move -360px in 30 steps 16ms apart,
release.

- **What happened.** The strip receives `pointerdown`, `mousedown` and then
  **`dragstart`**; only four `pointermove`s arrive and no `pointerup`. The row
  does not move. `.refract-front-dragging` is set, so the row's own drag logic
  did start; the browser's native link drag took the pointer stream away from
  it. Reproduced at three drag speeds and two distances.
- **Proof that only the native drag is in the way.** With one
  `document.addEventListener('dragstart', e => e.preventDefault(), true)`
  installed in the settled page and nothing else changed, the same drag
  advances the row by one card (`/scenes/199138` → `/scenes/199126`) and does
  not navigate. The drag-to-scroll implementation is correct.
- **Why it happens.** `.refract-front-hit` is an `<a href>` and reads
  `draggable: true`, with no `draggable="false"` and `-webkit-user-drag: auto`.
  The row advertises drag-to-scroll (`touch-action: pan-y` on the list, a
  `.refract-front-dragging` class, a `suppressClickUntil` window) and then lets
  the browser eat it.
- **The theme is worse here, which is why this is a finding and not a
  regression.** The same drag on the theme's row **navigates to
  `/scenes/199123`**, whether or not `dragstart` is suppressed: a user who
  drags the theme's carousel with a mouse opens a scene they did not ask for.
  The owned page at least does nothing. But "does nothing" is not what it
  promises, and one attribute closes it.
- **Note on round 1.** Round 1 recorded "a 340px drag advanced one card,
  `.refract-front-dragging` was set during it and cleared after". That is what
  I see too once the native drag is suppressed, so round 1's harness cannot
  have produced a `dragstart`. A real mouse does.

### N7. The tag-count popover is gone from the scene card, and is not on the list of things the page says it does not draw. (build, or document)

1440, dark, row 0, first visible card, real pointer held on the tag pill.

- **The theme.** The pill opens a popover holding **15 tag chips**, each its
  own anchor (`Big Dick` → `/tags/58`, `Big Tits` → `/tags/14`, and so on),
  plus a "see all" button carrying a `/scenes?c=...` filter. On this card the
  scene has 15 tags; the card beside it has 63 and the popover pages them.
- **The owned page.** The pill is a number painted on the canvas. It is inside
  the card's hit rect, so clicking it opens the scene, which is where the
  theme's pill anchor points too; what is gone is the popover and its per-tag
  links.
- **What should happen.** Either draw it or say so. The mount log's not-drawn
  list has five entries and names "the performer hover popup on a scene card"
  but not the tag one, so the one page that tells a user what it costs them is
  short by the larger of the two.
- **Rule.** P6, and the honesty standard F9 was fixed to meet. `LEDGER.md`
  already says hover popovers behind a card's counts are absent on every canvas
  grid and are "listed in the settings copy and the console"; on this surface
  the console lists one of them.

---

## 4. What passed, so the fix lane need not re-verify it

**Determinism.** Five cold loads at 1440x1520, identical every time: 439
document nodes, 3 canvases, 24 hit anchors, 0 DOM cards, rows 282.80 / 509.80 /
509.80, signature `tR--s-------------|t|rating,age,o,scenes`, the same head
card `/scenes/199138`, 0 horizontal overflow, **0 uncaught errors**.

**Route lifetime.** Three leave-and-return trips to `/scenes` by real link
clicks: 465 nodes on every return, exactly **one canvas per row** on every
return, 24 hits, 0 DOM cards, **0 orphaned `.refract-front-hit` and 0 orphaned
canvases**, history growing by one per navigation so every trip was
client-side, 0 errors.

**Both switches at once.** `refract.ownFrontPage` and `refract.webglSceneGrid`
on together, home / `/scenes` / home twice: 3 canvases on home and 1 on
`/scenes` every time, 465 nodes on every return, no context leak, 0 errors.

**Widths.** 3 canvases and **0 horizontal overflow** at 1440, 968, 807, 600 and
390. Hits 24 / 20 / 18 / 15 / 15. Row heights 282.8 / 509.8 / 509.8 down to
807 and 263.19 / 490.19 / 490.19 at 600 and 390.

**Modes.** Light falls back cleanly: 0 canvases, 270 DOM cards,
`refract-owned-front` never applied, `falling back to the theme front page:
light mode` logged, 0 errors. Lite draws, `tRl-s-...`. Reduced motion draws,
`tR-ms-...`. Reduced transparency draws unchanged.

**Row chrome is the theme's, to the pixel.** Heading 11.2px / 700 Albert Sans,
1.12px tracking, uppercase, `rgba(255,255,255,0.55)`, same box; see-all chevron
at the same rect with Stash's own href including the saved filter's full
criterion string; arrows at 16 / 1392, 32px; progress bar 1416 x 3 at the same
inset; strip 1416 wide. Everything matches except the scene strip's height,
which is F11.

**Arrow steps follow Stash's responsive table.** Real clicks on the next arrow:
3 cards at 1440, 2 at 968, 2 at 807, 1 at 600, 1 at 390, with the progress fill
moving 28.31 → 177 at 1440 and correspondingly at each width.

**Navigation.** The card hit opens `/scenes/199138` client-side. The see-all
chevron opens `/scenes?sortby=date&perPage=25` client-side with 25 cards.

**The favourite button.** 50.4px square, clears the 44px floor, correct
`aria-label` in the house voice ("Add Calista Melissa to favourites" /
"Remove ... from favourites"), correct `aria-pressed`, `tabindex="-1"` when it
is off the strip. A real click fires `RefractFrontSetFavorite`, flips the label
and the pressed state, and does not navigate. **It also rolls back correctly**:
with the mutation answered by a GraphQL error the label and `aria-pressed`
return to their previous values, with no uncaught error.

**Tab order.** Card, its studio link, its performer avatar, next card, in
reading order, every one of them `:focus-visible` with the house ring.

**Star precision.** The merge's precision read works and is the DOM's own
answer. The canvas draws 3.75, 3.75 and 4 for `rating100` 79, 78 and 81, which
is refract.js's chain at tenth precision; at the bundle's old default of full
precision the same three would all have drawn 4. On the accuracy question
behind the prompt: a rating100 of 92 is a true 4.6 and **draws as 4.5 on both
builds**: the theme's own DOM playing card shows 4.5 for performer 249 on
`/performers`. Refract recovers the value from Stash's `rating-100-N` banner
class, which truncates to a twentieth of the scale, so the canvas reproducing
4.5 is correct parity and the lost tenth is refract.js's, on every surface. See
the ledger note below.

**Performer avatars.** The canvas draws one avatar per performer, matching the
theme card for card across the visible row including the two-performer scene.

**Writes.** The only thing the guard swallowed on a plain load is stash-tv's
`ConfigurePlugin` and, on some loads, refract.js's own `configureUISetting`
sync, whose payload carries **no** `own*` or `webgl*` key. Same with the switch
off.

**Card geometry.** Scene card 320.00 x 192.00, performer card 280.00 x 419.00,
unchanged from round 1.

---

## 5. For the ledger

- **The badge-step disagreement (N2) and the hand-drawn pill marks (N4) are in
  the shared `grid/src/plate.ts`**, so the WebGL performer grid carries both.
  I measured them on the home page only.
- **Extend the existing reduced-motion favourite row** to say it is true on the
  owned home page too, not only the performer grid (N5).
- **A tenth-precision rating cannot be shown as a tenth by any Refract
  surface.** `ratingDisplay` reproduces refract.js's chain, which reads the
  value back out of Stash's `rating-100-N` class and so quantises to a
  twentieth: 92 becomes 4.5, 79 becomes 3.75. Both builds agree, so the owned
  page is right; the ledger should record that the limitation is refract.js's
  and lives in `initPerformerCards`, not in the canvas.
- **`__refractFrontGates().config.ascension` reads `false`** on an instance
  where Ascension is installed and enabled, while the mount log correctly names
  Ascension as not drawn. The log was fixed in F9 and the read-out was not, so
  the two now disagree about the same fact.
- **The saved-filter row's order is not stable between loads**, because Stash
  builds the row's own URL with a fresh `sortby=random_<seed>` each time
  (`random_69960573` on one load, `random_65873470` on the next). That is
  Stash's, it is identical with the switch off, and it is why a card-for-card
  comparison of row 2 between two builds is not possible.

---

## 6. What I could not exercise

- **The scene card's o-count mark.** No scene in row 0 has an o count, so the
  mark F7 also fixed there is still unverified on screen. Round 1 had the same
  gap.
- **The favourite heart's pixel parity on a favourited card.** Row 2's random
  sort puts a different performer in each slot on every load in each build, so
  the same card cannot be captured twice.
- **The canvas's own colour in light mode**, because the page deliberately
  falls back there.
- **Seven of the eight accents.** Only `refract-purple` is configured.
- **A touchscreen.** No touch events were dispatched, so the drag-versus-page-
  scroll contest on a phone is unverified, and N6's native-link-drag cause is a
  mouse-only mechanism.
- **Nine or more rows as a real configuration.** F4's re-verification used the
  same read-only response rewrite round 1 used; the server's list still has
  three entries.
- **The sparse entity, the Classic card fallbacks, the customiser round trip
  and the frame-cost measurement.** Round 1 exercised all four and the fix
  lane's regression sweep repeated the first three; I spent the budget on the
  click-through and the re-verification instead.
- **The shared plate on the WebGL performer grid**, where N2 and N4 also live.
