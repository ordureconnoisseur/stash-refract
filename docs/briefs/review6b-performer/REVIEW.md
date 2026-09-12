# Owned performer page: the final gate pass on the round-6 fixes

A short pass with one question: are `docs/briefs/review6-performer/REVIEW.md`
N1, N2 and N3 closed on the deployed build, and does the page still mount
clean from cold with no key set.

Reviewed on the deployed 1.25.0 ship candidate at
`C:\Users\ethork\.stash\plugins\refract\`, served by the user's real Stash
behind the auth proxy on `http://localhost:9998`.

**The build I measured.** `DEPLOYED_FROM.txt`'s last line reads "FULL TREE
27e4339 entity-pages (overseer, v1.25.0 SHIP CANDIDATE, six review rounds)
2026-09-12 17:22", parity 50/50. The deployed `refract.js` hashes
`98cef280c9ce`, which is the fingerprint the prompt names. The two files this
lane's fixes live in are the ship lane's rebuilt bundle and not the base the
round-6 review read: deployed `pages/dist/refract-pages.js` hashes
`1c10488574cb` and `pages/dist/refract-pages.css` `35b6eb826e97` with carriage
returns stripped, both byte for byte what `git show 27e4339:<path>` gives, and
both different from the `22dabe778f8a` and `4a3274abb4aa` the round-6 review
measured. So the fixes are live and the theme half is unchanged.
`C:\Users\ethork\.stash\plugins\` holds no `refract-*-dev` or `aa-*-css-dev`
directory, so no dev plugin is overriding anything: this is the shipped bundle,
with no `pre-solo` needed. The harness fingerprint of `refract.js` plus every
`css/*.css` printed `a52bc6fe1390` on every run in this report, start to
finish, so no number here straddles two theme builds.

Lane `review6b-performer`, probe port 9247, own copies of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9247 and nothing else (verified by substituting the port back and diffing
against the originals: both identical), plus a copy of `tools/measure/entity/`
so `stamped.sh` finds `pre-light.js`. No private copy of any probe step was
written. Every click is a real `Input.dispatchMouseEvent` press and release
through the shared probe's `PROBE_ACTIONS` `click` or `clickSel` step, every
key a real `Input.dispatchKeyEvent` through `PROBE_KEYS`, every hover a real
`PROBE_HOVER` pointer move, every resize an
`Emulation.setDeviceMetricsOverride` through a `resize` step, and reduced
motion a real `PROBE_MEDIA` feature emulation. Every action expression was
built by a small generator reading fragment files, because this shell eats a
backslash out of a heredoc.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, and then **no seed at all**, which is the stranger's first
load. Light mode arrived through `entity/pre-light.js` as `stamped.sh`
prepends it.

**Nothing was written.** After the whole matrix, `{ configuration { ui } }` on
:9998 holds `refract` as an object of **52 subkeys with no `own*` or `webgl*`
among them**, and the top level of `ui` holds none either, so there was nothing
to remove. `findPerformer(id:257)` still reads `August Ames`, `rating100: 95`,
`favorite: true`, `updated_at 2026-08-14T18:12:32+01:00`;
`findPerformer(id:265)` `hair_color: "Black"`, `updated_at
2026-08-14T18:11:45+01:00`; `findPerformer(id:513)` `updated_at
2026-08-14T18:15:29+01:00`; `findPerformer(id:1358)` `updated_at
2026-08-14T18:13:13+01:00`. All four are the values the round-6 review and the
ship lane recorded. The only swallowed operation on any run is stash-tv's
`ConfigurePlugin`, the "swallowed: 1" the ledger records, and the single
`console.error` per load is Apollo complaining that the guard swallowed it.

---

## 1. Verdict

**The performer page is safe to ship as the default.** All three round-6
findings are closed on the deployed build by their own numbers and not the fix
lane's: the return control now reaches 420 of 420 points across its face and
213 of 213 across its 44px band at 1600, 1440 and 1366 in both modes on the
performer whose header does not hang, a real centre click hands the owned page
back with zero lightboxes, and nothing moved on the performer whose header does
hang; every stop of a six-entity resize sweep at 600 and 807 now reads exactly
what a cold load at that width reads, in both directions; and Enter on the
card's own link navigates again while a pointer click on the picture still
opens Stash's lightbox on the master image. What would embarrass the author
first is no longer on this page: it is that the WebGL scene grid under the
Scenes tab draws a canvas in dark mode and none in light, which I tripped over
while measuring the performer band and which is a different switch's problem.

---

## 2. Re-verification

| Finding | Verdict | My own numbers |
|---|---|---|
| **R6 N1**, the return control is covered by the header photograph and a click on it opens a lightbox | **closed** | 257 at 1600, 1440 and 1366, dark and light, cold at each: control `[39, 94.3, 140.3, 21.9]` and band `[39, 72.2, 140.3, 44]` at all six, **420 / 420** points across the control's face, the review's own **71 / 71** at mid-height, **213 / 213** across the band, **zero blockers** at every point, `elementsFromPoint` at the centre returns `BUTTON.refract-pr-more [z 90]` first. A real click at the centre: `owned: true`, `.refract-pr-return` **0**, `.Lightbox` **0**, `.detail-header` 0, `#perf-rating-trigger` 1, band back at `[27, 76.8, 1546, 1002.6]` at 1600 and `[27, 76.8, 1386, 1004.3]` at 1440, 1107 page nodes, 423 band nodes, zero page errors |
| **R6 N1**, the 44px floor | **closed** | The band is bottom-anchored and 44 tall at every width: `[39, 72.2, 140.3, 44]` from 1366 to 1600 against a 21.9px control, and at 600 and 390 the control itself is already `[39, 71.3, 140.3, 44]` and `[39, 29.5, 140.3, 44]` with the band lying exactly on it. 420 / 420 and 213 / 213 at 600 and 390 too, and the return works at both |
| **R6 N1**, nothing moved on a hang performer | **closed** | 265 at 1600, 1440 and 1366, dark and light: control `[39, 94.3, 140.3, 21.9]`, bar `[12, 83.8, 1576, 32.4]` at 1600, `.detail-header-image` `[58.5, 155.2, 340, 510]`, all identical to the ship lane's readings. **420 / 420**, **71 / 71**, **213 / 213** at all six. Hand-back: band `[27, 76.8, 1546, 636.3]`, **498** page nodes, 299 band nodes, which is the gate's number to the decimal. 265 stops hanging at 1366 (`refract-ph-hang` absent) and is still 420 / 420 there |
| **R6 N2**, the card is 80px wider than its slot and the band 120px taller when 600 is reached by widening | **closed** | 257, 265, 513, 775, 970, 1358, one document each: 390, up through 600, 807, 968, 1600, then back down. Band height at 600, arriving from below / from above / cold: 257 **1905.2 / 1905.2 / 1905.2**, 265 **1381.0 / 1381.0 / 1381.0**, 513 **698.7 / 698.7 / 698.7**, 775 **689.6 / 689.6 / 689.6**, 970 **938.1 / 938.1 / 938.1**, 1358 **1067.8 / 1067.8 / 1067.8**. At 807: **1604.8**, **1080.6**, **398.3**, **393.3**, **637.7**, **767.4**, all three readings equal on all six. The slot is `200 x 299` at 600 and the inner card carries `style="width: 200px"` in every direction (it carried nothing when arriving from 390 on the base build), thumbnail `198 x 297`. No horizontal overflow at any of the 66 stops, zero page errors at any of them |
| **R6 N2**, the 20px alias residue on 265 | **closed** | 265 at 600: `.refract-pr-alias` `511 x 24` with **no** `.refract-pr-alias-more`, identical arriving from 390, from above, and cold. At 390 it is `301 x 44` with the disclosure, in both directions. 1358 genuinely needs the disclosure at 600 and carries it in all three readings (`511 x 44`, one `.refract-pr-alias-more`) |
| **R6 N3**, Enter on the card's link opens the lightbox | **closed** | 257 at 1600 dark, from `/performers/257/galleries`. The card's focusable run starts `A href=/performers/257`, chain `A` then `DIV.thumbnail-section.processed` then the card, so the fix is being tested on the shape that broke it. A real `Enter`: `.Lightbox` **0**, `[class*=Lightbox]` **0**, route `/performers/257/galleries` to **`/performers/257/scenes`**, and the capture log records one click, `target A href=/performers/257`. Zero page errors |
| **R6 N3**, the pointer still opens the lightbox | **closed** | A real click at the picture's centre (229, 372): `.Lightbox` **1**, `[class*=Lightbox]` **16**, the master image `/performer/257/image?t=1786727552` at natural **1600 x 1480**, route unchanged, `owned` still true. A real `Escape` closes it: **0** and **0**, zero page errors |
| **R6 N4**, the flip tab's glyph in light mode | **not this lane's, and not re-measured** | The ship lane declined it as a theme fix in `css/` or `refract.js`, and my remit was the three fixes. Still open as far as this report knows |

Tally: **seven of seven re-verified items closed**, one item out of remit and
still open by the ship lane's own ruling.

---

## 3. New findings, ranked by how often a user would hit them

Nothing here holds the switch back. The first is not this surface's.

### O1. The WebGL scene grid draws a canvas in dark mode and none in light, on the same route

**Steps.** `/performers/257`, 1600 x 1000, no key set, cold. Count
`#performer-page canvas`. Then the same load in light mode through
`entity/pre-light.js`.

**What happened.** Dark: **1** canvas, **1107** nodes under `#performer-page`.
Light: **0** canvases, **4037** nodes. Same on 265 during the N1 sweep: 498
nodes in dark against 638 in light. The owned band is byte-identical in both
modes (423 band nodes, band `[27, 76.8, 1546, 1002.6]`, card
`[58.5, 122.8, 340, 509]`, head `[425.5, 76.8, 1131, 983]`, 14 tiles, 8 meters,
9 tag chips, 6 tabs), so the difference is entirely under the Scenes tab: in
light the DOM scene cards render where the canvas should be, about 11 nodes per
card across 262 scenes.

**What should happen.** A switch that is on by default either engages in both
modes or says why not. Three thousand extra nodes on a phone or a laptop is the
cost the canvas exists to avoid.

**Frequency.** Every light-mode user who opens any page with a scene grid on
it, which after the inventory round is most of them. I only have the performer
page's Scenes tab as evidence.

**Rule.** 10.3's "the computed style matches the intent" read as behaviour, and
P3. **Fix.** Build, and **not in `pages/`**: this is the
`webglSceneGrid` owner's. It belongs in the ledger or in that lane's next pass
rather than in a performer fix.

### O2. Round 6 read 41 scene cards on the cold load where I read 40

**Steps.** `/performers/257`, 1600 x 1000 dark, no key, cold, five times.

**What happened.** `.scene-card` is **40** on all five of my loads and on the
light one; `docs/briefs/review6-performer/REVIEW.md` records 41 on its five. The
grid is lazy, so the count depends on where the first paint stops. Everything
else in that paragraph reproduces exactly.

**What should happen.** Nothing, but a later gate should not treat this one
number as exact when every other number on the list is.

**Frequency.** Not a user-facing fault at all. **Fix.** None; a note.

### O3. At 390 the return control sits on top of the page card, and the pointer's trip to it arms the theme's card back

**Steps.** `/performers/257` at 390 x 900, no key. Click More actions, then the
return control. Count the band's nodes. Then do the same with no hand-over at
all and a single real hover at `195, 170`.

**What happened.** At 390 the control's box is `[39, 29.5, 140.3, 44]` and the
page card's is `[95, 29.5, 200, 299]`, so they overlap across x 95 to 179. The
control still wins **420 of 420** of its own points and the return works, so
this is not N1 coming back. But the band comes back from a round trip with
**538** nodes against a cold **423**, and the 115 extra ones are the theme's own
lazy card back (`.refract-card-back`, `.refract-cb-*`: one dossier, 8 stats, 40
bar segments, 3 media items, 6 footer items) plus the card's own flip button.
It is **built once and does not grow**: 538 after the first, second and third
round trip, with the band box `[27, 12, 336, 2228]` unchanged at every one and
zero page errors. A plain hover over the card with no hand-over gives exactly
the same 538, so this is the theme's card hover and not a hand-over residue.

**What should happen.** Nothing for the ship. It is worth writing down because
a later gate counting band nodes at 390 will read 538 once a pointer has been
anywhere near the card, and because the owned card then carries two flip
affordances, the page's own "Show back photo" tab and the theme's card-back
button.

**Frequency.** Any phone-width pointer that crosses the card. The visible
effect is nil until something flips the card. **Fix.** None asked for; a ledger
note about the overlap and about which node count a 390 gate should expect.

### O4. 257's inner card is animated, so it is a poor witness for any box claim

**Steps.** The N2 sweep on 257, then the same sweep with
`PROBE_MEDIA="prefers-reduced-motion:reduce"`.

**What happened.** 257's `.performer-card` reads 205.1, 206.1 and 207.1 wide at
600 across three readings whose slot is exactly `200 x 299` every time, and the
same 5 to 7px excess at 390, 807, 968 and 1600. Under reduced motion it is
**exactly `200 x 299` in a `200 x 299` slot at every one of the eleven stops in
both directions**, and the photo tab's box goes from `[374.9, 351.1, 27.8, 41.2]`
to a clean `[370.5, 357.3, 27, 40]`. So the excess and the up-to-2.0px
disagreement between readings are the tier flourish's live scale, exactly as the
ship lane's build log guessed, and not a layout divergence. Band heights are
identical to the decimal throughout, which is why N2 still closes.

**What should happen.** Nothing. **Fix.** None; a note for whoever next quotes
a `.performer-card` box on a tiered performer. Measure under reduced motion or
measure the slot.

### O5. One of 81 points across the picture navigates instead of opening the lightbox

**Steps.** 257 at 1600 dark. Sample a 9 by 9 grid across
`.thumbnail-section` and record the topmost element at each point.

**What happened.** 68 points are the `IMG`, **1** is the card's bare anchor, and
the rest are the overlays that belong there (the photo tab, the theme's
card-back button, the rating and stat spans). A pointer click on that one point
navigates to `/performers/257` instead of opening the lightbox, because the N3
fix's new condition requires the target to be the section or an image inside it.
The destination is the page the user is already on, so the outcome is nothing.
The section's four corners report the band as topmost, which is the card's
border radius doing what it does to hit testing.

**Frequency.** About 1 per cent of the picture's area, with no consequence.
**Fix.** None.

---

## 4. What passed

Do not re-verify these.

**The stranger's first load, five times.** `/performers/257` at 1600 x 1000
dark, `pre-clear.js` and no seed,
`localStorage.getItem("refract.ownPerformerPage")` `null` and no `own*` or
`webgl*` key in the profile on any load. **Identical to the node five times out
of five**: `body.refract-owned-performer` true, 13 body children, one
`.refract-pr-host`, one `.refract-pr-stage`, one `.refract-pr-band`, **zero**
`.detail-header`, **1107** nodes under `#performer-page`, **423** in the band,
**141** in the card, band `[27, 76.8, 1546, 1002.6]`, card
`[58.5, 122.8, 340, 509]`, head `[425.5, 76.8, 1131, 983]`, **14** tiles, **8**
criterion meters, **9** tag chips, **3** alias chips, **1** Stash ID pill
reading `stashdb.org`, **1** extension island, **1** Advanced Rating trigger
showing a star, **6** tabs, **1** canvas, **40** scene cards, the photo tab at
`opacity: 0.85` titled "Show back photo" with `elementFromPoint` at its centre
returning the button itself, **1** lightbox opener, the front picture
`/performer/257/image?t=1786727552`, **zero** horizontal overflow, **zero**
page errors, one console error (Apollo on the guard's swallowed
`ConfigurePlugin`) and `swallowed: 1`.

**The plugins are intact inside the owned band.** Measured by class census
under `#performer-page`, not by eye: `body` carries
`refract-has-ascension`, the band holds one `.refract-ascension-badge`, one
`.refract-ascension-score` and Ascension's own `.hon-asc-score-display`,
performerSource's two `.psrc-btn` with their `.psrc-wrap`, `.psrc-dim` and
`.psrc-back`, the card overlay's `.stash-perf-rating`, `.stash-perf-age`,
`.stash-perf-ocount`, `.stash-perf-scenes`, `.stash-perf-country` and four
`.stash-perf-label`, and one `#perf-rating-trigger`. Every one of those is
inside `.refract-pr-band`, not merely somewhere on the document.

**Reduced motion.** A cold load at 1600 dark with
`prefers-reduced-motion: reduce` reads the same 1107 / 423 / 141 nodes, the
same band, card and head boxes, 14 tiles, 8 meters, 1 canvas, 40 scene cards,
the flip tab still present at 0.85 and still topmost at its own centre, zero
page errors.

**Light mode, on the band itself.** 257 at 1600 light: band, card and head
boxes identical to dark to the decimal, 423 band nodes, 141 card nodes, every
control and count the same, zero page errors. The only difference in the whole
document is O1.

**The hand-over round trip, three times on the same document.** At 390, the
widest it gets: band box `[27, 12, 336, 2228]` and 538 band nodes after each of
three real round trips, one `.refract-pr-card`, one photo tab, one lightbox
opener every time, zero page errors. At 1600 and 600 the return leaves 423 band
nodes, which is the cold number.

**Resize, 66 stops plus 12 more under reduced motion.** Zero throws, zero
horizontal overflow, zero page errors at any stop on any of the seven sweeps.

---

## 5. What I could not exercise, and why

- **R6 N4**, the flip tab's glyph in light mode. Out of remit for this pass and
  declined by the ship lane as a theme fix. It is still open.
- **The full click-through.** This was a three-fix pass by instruction, so the
  tabs, the edit hand-off, the confirmation dialogs, selection mode, the
  keyboard walk and lite mode are taken from round 6 unchanged. The three
  commits touch `pages/src/styles/pages.css`, `pages/src/performer/PageCard.tsx`
  and `pages/src/performer/AliasChips.tsx`, and the card's tab order and the
  return control's hit layer are the two things those could have moved; both are
  measured above.
- **The ledger walk.** Also out of remit for a three-fix pass. O1, O3 and O4
  are written as ledger candidates rather than as fixes.
- **Real touch input.** The 44px floor is verified as geometry and as a hit
  layer under a mouse pointer. No touch event was dispatched, so the claim is
  that the target is 44px and reachable, not that a finger was tried.
- **Sparse and stock comparisons beyond N2.** 775 was swept for N2 and read
  correct in both directions at every stop, but this pass did not re-walk its
  controls, and no 1.24 comparison was run because none of the three fixes
  changes what the theme's own page does.
