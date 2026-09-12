# Owned performer page: review round 6, the second gate pass

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`, served by the user's real Stash
behind the auth proxy on `http://localhost:9998`.

**The build changed under this lane mid-session, and both halves are recorded.**
The prompt named `e2e9c0a`; every run up to 13:58 measured that tree, and from
14:16 the deploy dir held `f94b3a1` (`DEPLOYED_FROM.txt`: "entity-pages
(overseer, v1.25.0 candidate, gate fixes + reduced transparency)", parity
50/50). The two trees differ in **one file**, `css/01_tokens.css`, and in
nothing else that ships: `refract.js` is `98cef280c9ce` on both,
`pages/dist/refract-pages.js` is `22dabe778f8a` on both and
`pages/dist/refract-pages.css` is `4a3274abb4aa` on both. I re-ran every
number that matters on `f94b3a1` and verified all **48 shipped files**
(`refract.js`, `refract.yml`, 21 `css/*.css`, 4 fonts, 5 `img/*.svg`, 18
`*/dist/*`) hash identically between `git show f94b3a1:<path>` and the
deployed copy with carriage returns stripped. The harness fingerprint of
`refract.js` plus every `css/*.css` was `31f850f74b4f` before the swap and
`a52bc6fe1390` after it, and never changed again.
`C:\Users\ethork\.stash\plugins\` holds no `refract-*-dev` or `aa-*-css-dev`
directory, so this is the shipped bundle.

The three `performer-inventory` commits the prompt names are all in the
deployed tree: `b1056f9` (N1 and N2), `582d0de` (N5) and `b73736e` (the Stash
ID pill) are each an ancestor of `e2e9c0a`, merged at `385be52`.

Lane `review6-performer`, probe port 9247, own copies of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9247 and nothing else, verified by diffing the copies back against the
originals with the port substituted, plus a copy of `tools/measure/entity/` so
`stamped.sh` can find `pre-light.js`. No private copy of any probe step was
written. Every click is a real `Input.dispatchMouseEvent` press and release
through the shared probe's `PROBE_ACTIONS` `click` or `clickSel` step; every
hover is a `move` step or `PROBE_HOVER`; every keypress is `PROBE_KEYS`; every
resize is a `resize` step or `PROBE_RESIZE`.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, and then **no seed at all** on the primary runs, which is the
stranger's first load. `pre-own-off.js` was used for the 1.24 comparison,
`pre-own-on.js` only to prove an explicit `"1"` behaves like unset, and
`pre-lite.js` and light mode where the tier needed them.

**Nothing was written.** After the whole matrix, `{ configuration { ui } }` on
:9998 holds `refract` as an object of **52 subkeys with no `own*` or `webgl*`
among them**, so there was nothing to remove. `findPerformer(id:257)` still
reads `rating100: 95`, `favorite: true`, `updated_at
2026-08-14T18:12:32+01:00` after guarded `r` `3` and `f` keypresses that put
`PerformerUpdate {rating100:60}` and `{favorite:false}` on the wire, and after
a deliberate keyboard walk that put `PerformerDestroy {"id":"257"}` on the
wire; `findPerformer(id:265)` still reads `hair_color: "Black"` and
`findPerformer(id:1358)` `updated_at 2026-08-14T18:13:13+01:00`. The only
unguarded write on any run is stash-tv's `ConfigurePlugin`, which is the
"swallowed: 1" the ledger records, and the single `console.error` per load is
Apollo complaining the guard swallowed it.

Entities: 257 (August Ames, rich, legendary tier, 14 tiles, 8 meters, 9 tag
chips, 3 aliases, 262 scenes), 265 (Ai Uehara, gold tier, ranked), 513
(Knkykttn97, one tile, untiered), 775 (Alehia, sparse, no photo), 970 (Miss
Lith Toilet Clips, the longest name), 1358 (Cherry Kiss, twelve aliases), plus
a ten-performer spread drawn by `scenes_count` for the frequency estimate in
N1.

---

## 1. Verdict

**This switch is close to safe as the default and is not safe yet, because one
of its own named controls does not work where most desktop users will meet
it.** Everything the round-5 gate asked for is there and measured: the header
photo flip is back as an always-visible "Show back photo" tab flush with the
picture's right edge at opacity 0.85 with a 44 x 44 target, turning the
portrait onto the same second picture the 1.24 page paints, with the same
two-phase curve, the reduced-motion snap, Enter and Space, and survival through
hover and five hand-over round trips; the portrait opens Stash's lightbox on
the master image and Escape closes it; the card's own link is still the first
tab stop; both confirmation dialogs now trap the keyboard; the Stash ID is
selectable text; five cold loads are identical to the node; five Edit round
trips and five route round trips leave nothing behind; seventy-two resize steps
across twelve sweeps throw nothing and overflow nowhere; and an explicit `"1"`
reads identically to unset. **What would embarrass the author first is the
"Back to Refract's page" control**: at 1440 and wider, on a performer whose
patched header does not take `refract-ph-hang`, 64 of the 71 points across that
button belong to the 1.24 page's header photograph, so a click on the label
does not come back, it opens a full-screen lightbox of the performer's portrait
over a page that is still handed over. Second would be that at a 600px
viewport reached by widening the window from phone width, the page card comes
out **280 x 419 inside a 200 x 419 slot**, 80px wider than the frame it sits in
and 120px taller than the same width reached from 807 or loaded cold, which the
1.24 page does not do at all.

---

## 2. Re-verification

### Round 5's five findings

| R5 | Finding | Status | What I measured |
|---|---|---|---|
| N1 | The header photo flip is gone | **closed** | 257 at 1600 dark, no key set. `BUTTON.refract-pr-pp-flip` at `[374.8, 351.2, 27.8, 41.2]`, `opacity: 0.85`, `title` and `aria-label` both `"Show back photo"`, `dRight` **0.0** and `dMidY` **-0.05** against the picture's own box, `elementFromPoint` at its centre returns the button, and the `::after` target measures **44 x 44**. A real click turns the picture onto `/scene/61939/screenshot?t=1781947884` (`naturalWidth` 2560), the title becomes `"Show front photo"`, and a second real click returns the portrait `/performer/257/image?t=1786727552` with the title back. Same picture, same source, as the 1.24 page. Present on 265, 513, 970 and 1358 at 27 x 40 with `dRight` 0.0 and `dMidY` 0.0; absent on 775, where the 1.24 page also draws nothing, and where the card's dossier tab is back at the picture's mid-height (`dMidY` 0.0). The dossier tab is still reachable, 44 to 45.75px below the photo tab on every performer that has both |
| N2 | Clicking the portrait no longer opens the lightbox | **closed** | 257 at 1600 dark, a real click at the picture's centre (228, 371): **1 `.Lightbox`**, **16 `[class*="Lightbox"]"`** nodes, the image `/performer/257/image?t=1786727552` at natural **1600 x 1480** in a box `[328.6, 28, 942.7, 872]`, route unchanged at `/performers/257/scenes`, zero errors. A real `Escape` closes it (`.Lightbox` 0). A real `Enter` on the opener with focus emulation on opens the same lightbox with the same box. The opener is a named control: Chrome's tree announces `button "View the photo at full size"` |
| N3 | The switch's help text names two losses and not the two above | **closed by the build, not by copy** | `refract.js:3406` is unchanged word for word. That is now correct: the premise is gone, because the back photo and the lightbox are both on the page, and the two losses the row does name (Stash's own details collapse, its blurred background image) are still true. I looked for a remaining Refract-side loss the row fails to name and did not find one |
| N4 | The card and the star row disagree about the rating | **still open**, ledgered | 257 at 1600 dark: card strip `RATING **4.75**`, `.rating-stars` `4.8` with `title="4.8"`. 265: card `RATING **3.75**`, stars `3.8`. Two renderings of one datum in one viewport, exactly as filed. The ledger's Theme-wide row says this needs the `refract.js` owner and `refract.js` did not change between `e95e56f` and `f94b3a1`, so the row is accurate and the finding stands |
| N5 | A confirmation dialog is not focus-trapped | **closed** on both dialogs | 257 at 1600 dark, real clicks to open and real keys after. Delete: focus opens on `BUTTON.btn.btn-secondary "Cancel"`, the modal carries `tabindex="-1"`, one real `Tab` puts focus on **`DIV.fade.modal.show`, inside the modal**, a second `Tab` reaches `BUTTON.btn.btn-danger "Delete"` still inside it, `Tab` then `Enter` leaves the dialog open with zero mutations, `Enter` alone closes with zero mutations and focus back on `BUTTON.btn.refract-pr-delete`, `Escape` the same. Auto tag behaves identically with `Confirm` in place of `Delete`. `Tab` `Tab` `Enter` does fire the action, which is the point: `MetadataAutoTag` on the Auto tag dialog and `PerformerDestroy {"id":"257"}` with a route change to `/performers` on Delete, both refused by the guard |
| residual | The rank is drawn twice on ranked performers | **still as recorded** | `RANKING 15 of 492` in the standing row and `15` on the page card's compact badge at `[364.7, 559.9, 30, 11.5]`. Round 5 said not to re-open N1 over it and I am not |

### The build-log items the prompt named

| Item | Status | My number |
|---|---|---|
| The "Show back photo" tab at the theme's position, opacity and name | **verified** | Above. Position `dRight` 0.0 / `dMidY` -0.05 on 257 and 0.0 / 0.0 on four others, `opacity: 0.85`, name `"Show back photo"` in the DOM and in Chrome's accessibility tree, 27.8 x 41.2 on the tiered card and exactly 27 x 40 on the untiered ones, which is the theme's own tab at the theme's own size |
| Turning the portrait onto the second image with the same source and fallback | **verified** | The turn hands Stash's `PerformerCard` a performer whose `image_path` is the back photo: the same `<img>` in the card's own frame changes `src` from `/performer/257/image` to `/scene/61939/screenshot?t=1781947884`, which is the URL the 1.24 page's `.refract-pp-backimg` carries. `findPerformers` with `custom_fields: {field:"refract_back", modifier: NOT_NULL}` still answers count 0 on this library, so the override branch is untested here (section 5); the fallback branch is what every real performer gets and it is what I measured. `pages/src/performer/backPhoto.ts` reads `refract.cbSrc` by refract.js's own key, and that key exists in the server's UI config |
| The turn curve and the reduced-motion snap | **verified** | Real click, `transform` on `.thumbnail-section` sampled every 30 ms: `refract-pr-card is-turn-out` with the matrix collapsing `matrix3d(0.999982, ...)` at 202 ms to `matrix3d(0.652607, ...)` at 343 ms, then `refract-pr-card is-turn-in is-back` from `matrix3d(0, 0, -1, ...)` at 388 ms back to rest by 641 ms, with the picture swapping at the hidden edge. Two phases, `is-turn-mid` in none of 22 samples, about 490 ms end to end. Under `PROBE_MEDIA="prefers-reduced-motion:reduce"`, `matchMedia` true, the class goes straight from `refract-pr-card` to `refract-pr-card is-back`, `transform` is `none` in **16 of 16** samples and no `is-turn-*` class ever appears |
| Enter and Space | **verified** | Real keys on the focused tab, both flip the picture to `/scene/61939/screenshot` and change the title to `"Show front photo"`, and focus stays on the tab. With `PROBE_KEYBOARD=1` the tab matches `:focus-visible` and computes `outline: rgb(192, 132, 252) solid 2px` plus `box-shadow: rgba(168, 85, 247, 0.45) 0 0 0 2px`. The build log's claim that the border goes to `rgba(168, 85, 247, 0.28)` does not reproduce: the border reads `rgba(255,255,255,0.12)` on three sides and `rgba(255,255,255,0.92)` on top. The ring is there and is the house ring, so this is a build-log correction rather than a finding |
| Persistence through hover and the More actions door | **verified** | 257 at 1600 dark. Flipped to the back, then a real pointer move onto the portrait: the card stays `refract-pr-card is-back has-photo-flip` with `/scene/61939/screenshot` and the title `"Show front photo"`. Five More actions round trips: handed over gives `owned: false`, band 0, one `.refract-pr-return`, one `.detail-header`; every return gives the flipped face back, `refract-pr-card is-back has-photo-flip`, the same picture, the same title, the lightbox opener present, zero errors, five times out of five. **The return has to be made with Escape or with a click in the leftmost 14px of the control; see N1** |
| The portrait click opening Stash's lightbox with the master image, Escape closing it | **verified** | Above |
| The card link kept for keyboard users | **verified as a tab stop, and the build log's behaviour claim is wrong; see N3** | Stop 1 inside the card is still `A href="/performers/257"` and Chrome's tree announces it `link "August Ames"`. The lightbox opener is a separate stop announced `button "View the photo at full size"`, the photo tab `button "Show back photo"` and the dossier tab `button "Flip card"`. But a real `Enter` on stop 1 opens the lightbox rather than navigating, because the capture handler's `t.closest(".thumbnail-section")` test passes for the anchor itself: the anchor is a **child** of `DIV.thumbnail-section.processed`, not its parent |
| The focus trap in the confirmation dialogs | **verified** | R5 N5 above. All four bundles' copies of `confirmFocus.ts` now hash identically at `3a108942e14f` (`pages`, `pages-tag`, `pages-studio`, `pages-group`), so the build log's "three more files" item is closed in the source the deploy was built from |
| The Stash ID printed as selectable text | **verified** | 257 at 1600 dark, the anchor and its sibling read with the DOM: `<a class="refract-pr-sid-pill">stashdb.org</a><span class="refract-pr-sid-value">012bfcc4-fbfa-442d-b284-992614f325d0</span>`, no `title` on either, `href` the UUID, `user-select: auto`, `font-variant-numeric: tabular-nums`, `word-break: break-all`, 11.2px / 500 at `rgba(255,255,255,0.55)`. One line at 1600 (`[1085.7, 492.5, 224.8, 15.7]`), two lines at 390 with zero horizontal overflow. 1358 reads `6559779e-ffa1-4b45-b678-38f95b55218f` and 265 `c604de77-b8ee-4508-9091-94d33160ccd1` the same way. The 1.24 page for comparison prints `StashDB` with the UUID **only in a `title`**, which is not text, so the owned page is now ahead of both the 1.24 page and parity with Stash's own on this field. Contrast from rendered pixels: **6.16:1** dark, **6.95:1** light, against the build log's claimed 6.17 and 6.95 |

### Carried items from earlier rounds

| Item | Status | My number |
|---|---|---|
| R4 N2, the Advanced Rating trigger is missing during a hand-over | **still open, accepted and ledgered** | 265 at 1600 dark, five Edit round trips with real clicks on `.refract-pr-edit` and on the form's Cancel: in Edit `#perf-rating-trigger` **0** with header class `detail-header edit full-width refract-pe` and 30 inputs, and **1** on every one of the five returns. Five More actions round trips on 257: 0 while handed over, 1 on every return. Ascension (`asc` 1) and performerSource (`psrc` 2) are present throughout, including inside the edit form, so the plugins are intact through the door and back |
| R3 F1, a hand-back loses the Advanced Rating control | **still closed** | 265, fresh: 498 elements under `#performer-page`, 299 in the band. Five Edit round trips: **498 / 299 five times out of five**, `adv=1 asc=1 psrc=2 qg=1 stars=1 tiles=10 tabs=6`, one host, one stage, one band, zero `.detail-header`, 13 body children, zero errors. The counts are 9 higher than round 5's 489 / 290, which is exactly the nine nodes the inventory lane's two controls add |
| R1 F12, 0 x 0 focus stops in `GridCard` | **still open, ledger, owned band still the better half** | 257 at 1600: the owned band holds **43** focusables of which **8** are zero-sized (`A`, `A`, `A.scene-count`, `BUTTON.minimal.btn`, `BUTTON.minimal.tag-count`, `BUTTON.minimal.count-icon`, `BUTTON.minimal.count-value`, `BUTTON.minimal.collapse-button`). Document totals **384 / 88**, against round 5's 386 / 90. The two new controls added two real stops and no zero-sized ones |
| Ledger, the performer card's dash strip and `.stash-perf-empty` | **still both true, still one question** | 513 reads `RATING - AGE - O COUNT - SCENES 124` with **3** `.stash-perf-empty`, 970 **3**, 1358 **2**, 265 **1**, 257 **0**, 775 draws no strip. Every `.stash-perf-empty` computes `opacity: 1` and the ordinary ink (`rgba(255,255,255,0.92)` or `0.55`), so the class still matches no rule in `css/` |
| Ledger, the hand-back rows | **accurate as written** | 257 at 1600 dark: a real click on More actions gives `owned: false`, band 0, one `.refract-pr-return`; a real `Escape` gives `owned: true`, 1107 / 423, `#perf-rating-trigger` 1, `.refract-pr-return` 0, zero `.detail-header`, zero errors, and the reading is the cold load's to the node |
| R2 N1, the long name at 320 | **still closed, both sweep directions** | 970 launched at 320: name 231 wide, `scrollWidth` 257, truncated, `title="Miss Lith Toilet Clips"`. Resized to 1600 in the same document: 257 wide, not truncated, `title` **null** |
| R2 N7, the Stash ID pill's hover | **still closed, with the pill's new shape** | 257 at 1600 dark, a real pointer at (1040, 500), `:hover` confirmed true on the element. Fill `rgba(255,255,255,0.05)` to `rgba(255,255,255,0.08)`, rim `0.12` to `0.22`, ink `rgb(192,132,252)` and `text-decoration: none` unchanged, which is round 5's reading exactly. The UUID beside it is unaffected at `rgba(255,255,255,0.55)`, so adding the value did not move the pill's hover |
| Ledger, `refract-ph-hang` and the plugin-facing rules scoped to `.refract-ph` | **still open, and it is now load-bearing for N1** | The hang class is what decides whether the hand-over's header photograph covers the owned page's return control. 15 of 16 performers sampled take `refract-ph-hang`; 257 does not |

**Tally: of round 5's five findings, four closed and one (N4) still open with an
accurate ledger row. Of the ten build-log items the prompt named, ten verified,
with two corrections to the log's own wording (the tab's border colour, and
`Enter` on the card's anchor). Of the seven carried items, two still closed,
three still open exactly as recorded, one accurate as written, and one now
implicated in a new finding.**

---

## 3. New findings, ranked by how often a user would hit them

### N1. "Back to Refract's page" is 90 percent covered by the 1.24 page's header photograph, and a click on the label opens a lightbox instead of coming back

**Steps.** 1440 x 1000 or wider, dark or light, `/performers/257`, no key set.
Click More actions. The page hands over to Stash's own and a control reading
"Back to Refract's page" appears in the gutter above it. Click it.

**What happened.** Real pointer clicks, cold loads at each width.

| | the control | what a click at its centre does |
|---|---|---|
| 257 at 1600 dark | `[39, 94.3, 140.3, 21.9]`, **7 of 71** sample points across its width reach it | **does not return.** `owned: false`, `.refract-pr-return` still 1, and **`.Lightbox` goes to 1**: the performer's portrait opens full screen over a page that is still handed over |
| 257 at 1500 and 1440, dark and light, cold | the same box, **7 of 71** and **9 of 71** | the same: no return, one lightbox |
| 257 at 1366, 1280, 1200, 1024 | the same box, **71 of 71** | returns correctly |
| 257 at 968 and 390 | `[39, 129.3, ...]` and `[39, 29.5, 140.3, 44]`, **71 of 71** | returns correctly |
| 265, 513, 970, 1358 at 1600 | **71 of 71** each | returns correctly |
| 775 at 1600 (no photo) | **71 of 71** | returns correctly |

`elementsFromPoint` at the button's own centre on 257 at 1600 returns, in
order: `DIV.refract-pp-front`, `DIV.refract-pp-stage` (z 3), `BUTTON.btn.btn-link`
(the 1.24 page's own picture button, which is what opens the lightbox),
`DIV.detail-header-image.refract-ph-card.refract-pp-host` (z **60**, from
`03_cards.css:824`'s legendary tier lift), and only then
`BUTTON.refract-pr-more`. A capture listener on `document` confirms where the
press lands: `DIV.refract-pp-front`, then `BUTTON.btn.btn-link`. Nothing
reaches the return control.

**Why it is width- and entity-conditional, measured.** During the hand-over the
theme re-patches Stash's header, and whether that header's photograph sits
above or below the return bar is decided by `refract-ph-hang`:

| | `refract-ph-hang` | `.detail-header-image` box | overlaps the return bar |
|---|---|---|---|
| 257 | **absent** | `[53.1, 62.7, 350.9, 526.3]` | **yes** |
| 265, 513, 775, 970, 1358 and ten more drawn by `scenes_count` (705, 1233, 919, 1239, 1037, 1080, 385, 950, 1050, 261, 707) | present, all 15 | `[58.5, 122.8, 340, 510]` on all 15 | no |

So **1 of the 16 performers I sampled** reaches this, and it is the one the
reviews use, because what makes 257 different is that it has enough content for
refract.js to decide the card does not hang. Below 1440 the header stacks and
the overlap goes away whatever the hang class says.

`.refract-pr-return`'s own comment in `pages/src/styles/pages.css:1002-1008`
says it is "Rendered above Stash's own page", and the rule is
`padding: 0.5rem 27px 0` and nothing else: the element is `position: static`
with `z-index: auto`, so it is above nothing. That part is unconditional.

Recorded beside it, on the same control: it is **21.9px tall** at every width
from 1024 to 1600 and 44 at 390, so on a touch screen held in landscape it is
under the floor.

**What should happen.** Escape returns correctly at every width and on every
performer I tried, so the behaviour exists and only the hit layer is wrong. The
control needs a stacking position of its own (it is the page's own element
outside Stash's tree, so `position: relative` with a z above the theme's tier
lift costs nothing), or it needs to sit where the patched header cannot reach
it, and it needs the 44px floor the rest of the page holds.

**Frequency.** Every More actions hand-over on a performer whose header does not
hang, at 1440 and wider, which is most desktop windows. The outcome is the worst
kind: not an inert click but a confident wrong one, a full-screen photograph
where the user asked to go back, with the only way out being a key they were
not told about.

**Rule.** P6 (the way back is a control that is present and cannot be used),
10.3's "No React node relocated; every click still lands on Stash's element"
read the other way round, and 6.21 for a source comment that asserts a
behaviour the rule does not implement. The ledger's row about the theme's
`.refract-ph`-scoped rules not following the owned band is the general case.

**Fix.** Build, in `pages/src/styles/pages.css`, plus the floor.

### N2. At 600px reached by widening the window, the page card is 80px wider than its slot and the band is 120px taller, and the 1.24 page does not do this

**Steps.** Load `/performers/513` at 390 x 900, no key set. Resize to 600 x 900
and settle. Compare with a cold load at 600, and with 1600 then 600.

**What happened.** The band is a grid; the card row's height and the card's own
box diverge by the direction you arrived from.

| | `grid-template-rows` | `.refract-pr-card` (the slot) | `.performer-card` (Stash's card) | `.thumbnail-section` | band height |
|---|---|---|---|---|---|
| cold at 600 | `299px 364.656px` | `200 x 299` | `200 x 299` | `198 x 297` | 698.7 |
| 1600 then 600 | `299px 364.656px` | `200 x 299` | `200 x 299` | `198 x 297` | 698.7 |
| **390 then 600** | **`419px` 364.656px** | **`200 x 419`** | **`280 x 419`** | **`278 x 417`** | **818.7** |
| cold at 390 | `299px 463.844px` | `200 x 299` | `200 x 299` | `198 x 297` | 797.8 |

So after widening from 390 the inner card is **80px wider than the wrapper it
sits in** and 120px taller than it should be, the card's centre lands 40px
right of the band's centre, and the head and everything under it are pushed
down 120px. The picture itself is not distorted (`aspect-ratio: 2/3` with
`object-fit: cover` holds), and there is no horizontal page overflow.

It is every entity and it is always the same 120:

| entity | band at 600 arriving from 807 | arriving from 390 | delta |
|---|---|---|---|
| 257 | 1905.2 | 2025.2 | +120 |
| 265 | 1381 | 1521 | +140 |
| 513 | 698.7 | 818.7 | +120 |
| 775 (no photo at all) | 689.6 | 809.6 | +120 |
| 970 | 938.1 | 1058.1 | +120 |
| 1358 | 1067.8 | 1187.8 | +120 |

775 has no portrait of its own (Stash answers its shared silhouette and the page
draws neither new control), so this is the slot's own measurement and not the
picture's. Two entities show a smaller version at 807 as well (265 1080.6 against 1100.6,
513 398.3 against 453.3); the other four are identical at 807 and every entity
is identical at 968, 1440 and 1600 in both directions.

**The 1.24 page does not do it.** Same entity, same two sweeps, switch off:
`.detail-header` 672.2 tall and `.detail-header-image` `[44.5, 117.3, 200, 300]`
**in both directions**.

**What should happen.** The slot and the card agree at every width however that
width was reached. The shape of the numbers says one of the two is measured once
and not remeasured on a growing viewport, and that the remeasure does fire on
the next step, because 807 and above are correct.

**Frequency.** Anyone who drags a desktop window narrow and back, and anyone on
a tablet that reports 600 after a rotation. Lower than N1 because it needs a
resize, and because it repairs itself at the next breakpoint.

**Rule.** P7 (120px of band height that encodes nothing) and 10.3's "Survives at
the stacked or narrow width". The review template's resize rule exists for
exactly this class.

**Fix.** Build, in `pages/`.

### N3. Enter on the card's own link opens the lightbox, so the page has two tab stops that do the same thing, and two documents say otherwise

**Steps.** 1600 x 1000, dark, `/performers/257`, no key set. Focus the first
focusable inside the card (`A href="/performers/257"`) and press a real `Enter`.

**What happened.** `.Lightbox` goes to 1. The navigation is cancelled, because
`onCardClickCapture` in `pages/src/performer/PageCard.tsx:275-288` takes the
click whenever `t.closest(".thumbnail-section")` is truthy, and a
keyboard-synthesised click's target is the anchor, which is a **child** of
`DIV.thumbnail-section.processed`: the chain reads
`A` then `DIV.thumbnail-section.processed` then
`DIV.performer-card...refract-card-tier-legendary` then `DIV.refract-pr-card`.

`docs/briefs/performer-inventory/BUILD_LOG.md` says "The anchor is untouched: it
is still the FIRST tab stop inside the card and `Enter` on it still navigates",
and `PERFORMER_ROUTE_MAP.md` row 2a repeats the shape of it. The first half is
true and the second is not.

**What should happen.** Nothing a user wanted is lost, because the anchor's
destination is the page they are already on, so this is a low-severity finding
by outcome. But it means the tab order now offers `link "August Ames"` and
`button "View the photo at full size"` one stop apart with the same effect, and
the pointer test should say what it means (the target is the picture, not merely
inside the thumbnail section), or the anchor's keyboard activation should be let
through.

**Frequency.** Every keyboard user who tabs into the card, which is rare, and
harmless when it happens. It is ranked here because the two documents are
wrong, not because the behaviour hurts.

**Rule.** 10.3's "the computed style matches the intent, not just that the rule
shipped", applied to a handler rather than a rule. P4 in spirit: the click no
longer reaches Stash's element, and that was a deliberate choice for the pointer
and an accident for the keyboard.

**Fix.** Build (one condition), or a documentation correction if the current
behaviour is wanted.

### N4. The flip tab's glyph is unreadable in light mode, on this page and on the 1.24 page alike

**Steps.** 1600 x 1400, light mode genuinely on through `entity/pre-light.js`,
`/performers/257`. Look at the tab on the picture's right edge.

**What happened.** The tab keeps its dark plate and the glyph flips to the light
palette's ink, so both are near black.

| | plate | glyph `color` | measured from rendered pixels |
|---|---|---|---|
| owned page, dark | `rgba(10, 10, 12, 0.62)` with `backdrop-filter: blur(10px)` | `rgba(255, 255, 255, 0.92)` | plate `rgb(90,59,41)`, glyph core `rgb(231,219,212)`, **7.51:1** across the glyph's own box |
| owned page, light | the same `rgba(10, 10, 12, 0.62)` | `rgba(0, 0, 0, 0.88)` | plate `rgb(90,59,41)`, glyph core `rgb(32,20,14)`, **1.93:1** across the glyph's own box, about **1.8:1** against the plate |
| 1.24 page, dark | `rgba(10, 10, 12, 0.62)` | `rgba(255, 255, 255, 0.92)` | same recipe |
| 1.24 page, light | `rgba(10, 10, 12, 0.62)` | `rgba(0, 0, 0, 0.88)` | same recipe, same defect |

The card's own dossier tab computes the identical `background-color` and
`color`, so this is the theme's `.refract-card-flip-btn` recipe rather than
anything `pages/` wrote, and the 1.24 page has it too. **It is parity, so it
is not a reason to hold this switch**, and it is a real light-mode defect that
the gate should not ship without recording: the owned page's photo tab is
always visible at 0.85 where the dossier tab is revealed on hover, so this page
is where a light-mode user meets it first.

`docs/briefs/performer-inventory/BUILD_LOG.md` measured the glyph's composition,
position, plate, target and accessible name and never measured it in light mode,
which is the 10.3 box that was left unticked.

**What should happen.** The plate is a fixed dark surface in both modes, so the
glyph should be a fixed light ink rather than `currentColor`, or the plate
should follow the mode. One declaration either way, in `css/`, so it belongs to
whoever owns `16_playing_card.css`.

**Frequency.** Every light-mode user, every performer with a picture, on the
owned page and on the 1.24 page.

**Rule.** 3.9 and 10.3's light-mode contrast line. P5 read strictly: light is
one of the five tiers and this effect has no defined answer in it.

**Fix.** Design ruling (which half moves) then one CSS declaration, in the
theme's file, not this bundle's.

---

## 4. What passed

Do not re-verify these.

**The stranger's first load.** `/performers/257`, 1600 dark, `pre-clear.js` and
no seed: `localStorage.getItem("refract.ownPerformerPage")` is `null` and the
page mounts owned, with `body.refract-owned-performer`, one `.refract-pr-host`,
one `.refract-pr-stage`, one `.refract-pr-band`, zero `.detail-header`,
Ascension's badge present, both `.psrc-btn`s present, `#perf-rating-trigger`
present, the photo tab at 0.85 and the lightbox opener over the picture.

**Five cold loads**, 257 at 1600 dark, no key, each a fresh document and
profile: identical to the node five times out of five. **1,107** elements under
`#performer-page`, **423** in the band, **141** in the card, band
`[27, 76.8, 1546, 1002.6]`, 14 tiles, 8 criterion meters, 9 tag chips, 3 alias
chips, 1 Stash ID pill with its UUID, 1 extension island, 1 Advanced Rating
trigger, 2 psrc buttons, 6 tabs, 1 card, 1 canvas, 41 scene cards, 13 body
children, `swallowed: 1`, zero errors, zero horizontal overflow. The photo tab
reads `opacity: 0.85`, `dRight` between -0.1 and +0.1, `dMidY` between 0 and
0.05, `elementFromPoint` the button, and the dossier tab 45.3 below it, on all
five.

**An explicit `"1"` is identical to unset, to the node.** With `pre-own-on.js`
locked on `Storage.prototype`: 1,107 / 423 / 141, the same band box, 14 / 8 / 9
/ 3, adv 1, asc 1, psrc 2, 6 tabs, 1 canvas, 41 scene cards, 13 body children,
the photo tab at 0.85 flush and centred, the lightbox opener present, the UUID
present, zero errors. With `pre-own-off.js` the 1.24 page comes back
(`.detail-header full-width refract-ph`, `.refract-pp-stage` present, the
picture a `button.btn-link` 351 x 526.4).

**Five Edit round trips on 265**: 498 / 299 every time, `adv=1 asc=1 psrc=2
qg=1 stars=1 tiles=10 tabs=6`, lightbox opener 1, 13 body children, one host,
one stage, one band, zero `.detail-header`, zero errors. Stash's own form
arrives with 30 inputs and the theme's own `Set image (back)...` beside Stash's
`Set image...`, so setting a back photo is still possible from the owned page.

**Five route round trips.** A real click on the navbar's `/performers` link,
then `history.back()`, five times. The list route in between holds **0** bands,
**0** stages and **0** hosts; every return reads 1,107 / 423 with
`adv=1 asc=1 psrc=2 tiles=14 tabs=6`, the photo tab and the lightbox opener
back, 13 body children, zero errors.

**Tabs.** Scenes to Galleries to Images to Groups to Appears With to Edit Tags
and back to Scenes, each a real click on a link scrolled into view: the URL is
correct at every step (`/performers/257/galleries`, `/images`, `/groups`,
`/appearswith`), `active` names the tab that was clicked, the band and both of
Stash's toolbars are present at every step, `#perf-rating-trigger` is present at
every step, and errors stay 0. Node counts under `#performer-page` read 1,107,
567, 568, 525 and 962 across the first five. The sixth is
`PerformerTagsOverhaul`'s: it does not own a route (the URL stays
`/appearswith`) and it leaves its panel behind, taking `#performer-page` to
10,274 and then 10,714 on the way back to Scenes, which is round 4's environment
note holding on both pages.

**Twelve resize sweeps, seventy-two measured steps.** 257, 265, 513, 775, 970
and 1358, each swept 1600 to 390 and 390 to 1600 through 1440, 968, 807 and 600,
measured at every step. **Zero errors and zero horizontal overflow at every one
of the 72 steps**; 6 tabs and the Advanced Rating trigger present at every step;
the photo tab present, at 0.85, with `dRight` within 0.1 and `dMidY` within 0.1
at every step on every performer that has a picture; the dossier tab between 44
and 45.75 below it; the lightbox opener present at every step. Both directions
land on identical numbers at 1600 and at 390 for all six. The one divergence is
N2's, at 600.

**`PROBE_RESIZE` both directions** on 257: `390x844,1600x1000` ends at the cold
load's numbers to the decimal (band `[27, 76.8, 1546, 1002.6]`, 1,107 nodes,
tab `[375.2, 350.4, 27.9, 41.3]`, `dRight` 0.0, `dMidY` -0.05, dossier 45.45,
opener covering the picture); `1600x1000,390x844` ends at band
`[27, 12, 336, 2228]` with the same tab readings and zero overflow.

**The keyboard, with real keys, on the user's own Stash.** 257 with no key set:
`r` `3` fires exactly one `PerformerUpdate {"id":"257","rating100":60}`; `f`
fires exactly one `{"id":"257","favorite":false}`; `e` hands over to
`.detail-header.edit.refract-pe` with 46 inputs and fires nothing. Every one is
a single mutation and every one was refused.

**The 44px floor at 390**, from `getBoundingClientRect` and the `::after`
targets: Edit 44.2 x 44, Auto tag 78.7 x 44, More actions 95.2 x 44, the two
psrc buttons 165.1 x 44 and 137 x 44, Delete 58.5 x 44, the details More 44 x
44, the favourite 44 x 44, `#perf-rating-trigger` 44 x 44, the three tab links
108.8 / 75.3 / 67.3 x 44, the Stash ID pill 78.8 x 22 with a **76.8 x 44** hit
target, the tag chips 19.7 tall with **44** hit targets, and the photo tab and
the dossier tab 27.8 x 41.2 each with a **44 x 44** `::after`. Everything the
page draws clears the floor on the short axis. The alias chips are 24 tall with
no hit extension and are not controls (section 5).

**Degrading in tiers**, 257 at 1600, counted under `#performer-page` and over
the whole document:

| condition | animations | elements with a computed `backdrop-filter` (page / document) | the band's own blur |
|---|---|---|---|
| dark, plain | 29 | 67 / 69 | `filter: blur(52px) saturate(1.18)`, opacity 1 |
| `prefers-reduced-motion: reduce` | **0** | 67 / 69 | unchanged |
| `prefers-reduced-transparency: reduce` | 29 | **0 / 0** | **`none`, opacity 0.35** |
| both media features | **0** | **0 / 0** | **off** |
| lite | **0** | **2 / 2** | **off** |
| light, genuinely on | 69 | 147 / 149 | `blur(52px) saturate(1.18)` |
| light plus reduced transparency | 69 | **0 / 0** | **off** |

Seven conditions, seven defined answers, and the new reduced-transparency strip
in `f94b3a1`'s `css/01_tokens.css` does reach this page: **69 to 0** across the
whole document, against the `polish-ship-2` log's claimed 64 to 0 on this route.
Lite is the one tier that leaves anything, and the two are Stash's own chrome
rather than the band (see section 6).

**Light mode, genuinely on** through `entity/pre-light.js`: 257 owned with 4,037
elements under `#performer-page` (higher than dark because the scene grid hands
back in light, which `polish-final` documents), 14 tiles, the photo tab and the
lightbox opener present, `WEIGHT 52 kg (115 lb)` intact, zero errors, zero
overflow. The contrast table below is measured in both modes.

**Contrast, from rendered pixels**, 257 at 1600 x 1400, ground sampled as the
mode pixel of each element's own box inset 1px:

| element | size / weight | dark | light |
|---|---|---|---|
| name | 28 / 600 | 12.92 | 14.40 |
| standing label | 10.08 / 600 | **4.69** | **5.86** |
| standing tail | 14 / 400 | 5.78 | 6.58 |
| alias chip | 11.2 / 500 | 8.78 | 6.69 |
| tile label | 10.08 / 600 | 6.23 | 6.58 |
| tile value | 14 / 400 | 14.21 | 13.98 |
| tile tail (imperial weight) | 14 / 400 | 6.02 | 6.77 |
| meter label | 10.08 / 600 | 5.96 | 6.41 |
| meter value | 11.2 / 600 | 7.13 | 10.25 |
| details body | 14 / 400 | 16.38 | 15.93 |
| More | 12.25 / 600 | 7.35 | 11.20 |
| Stash ID pill | 11.2 / 500 | 5.95 | 9.50 |
| **Stash ID value, the UUID** | 11.2 / 500 | **6.16** | **6.95** |
| tag chip | 11.2 / 500 | 14.38 | 13.43 |
| Edit | 12.25 / 600 | 6.02 | 10.76 |
| Delete | 12.25 / 600 | 8.12 | 9.21 |
| active tab | 11.2 / 600 | 15.27 | 14.88 |
| photo tab glyph | icon | **7.51** | **1.93**, see N4 |

Every text element clears 4.5:1 in both modes. The worst is the standing label
at 4.69 dark, against round 5's 4.97 on the same element; both readings clear
the floor and the element's box is 41.7 x 13.1 with a 2 percent ground share,
which is where that instrument is weakest.

**The imperial weight** survives: `WEIGHT 52 kg (115 lb)` at 1600, 1440, 968,
807, 600 and 390, in both modes, with the tail at 6.02 dark and 6.77 light.

**The sparse case.** 775 at 1600: band `[27, 76.8, 1546, 396.1]`, 269 elements,
106 in the band, 0 tiles, no read-out plate, no strip, no tags, no canvas, no
photo tab, no lightbox opener, the dossier tab back at the picture's mid-height,
and one line reading "No details recorded yet. Edit adds them, and Auto tag
looks for scenes that match this name." Sentence case, no jargon, no em dash,
and it tells the reader what to do, which is 6.22. Its More actions return
control works at every width, because there is no header photograph to cover it.

**Voice.** The band's rendered text on 257 and 775 contains zero em dashes and
no emoji of Refract's own. The return control reads `Back to Refract` U+2019
`s page`, read as codepoints rather than as piped text, which is correct and
not the mojibake a naive transport reports (section 5).

**Two switches at once.** This is the default state rather than a special case:
every measurement above ran with the WebGL scene grid also on, and the Scenes
tab renders one canvas over 41 DOM card hosts with the band intact and zero
errors, on five cold loads and five route round trips.

**Accessible names**, from Chrome's tree over every `button` and `a[href]` in
the band. The page names its own controls: `link "August Ames"`,
`link "Canada 15"`, `link "SCENES 262"`,
`button "View the photo at full size"`, `button "Show back photo"` (description
the same), `button "Flip card"` (description the same),
`button "Remove from favourites"` with `pressed: true`, `Edit`,
`Auto tag...`, `More actions`, `Delete`, `More`, `link "stashdb.org"`, the nine
tag links by their tag names, and performerSource's two with their own
descriptions (`Better image... 3598x3328` / "Current master 3598x3328" and
`Back image... default` / "No dedicated back; the card uses Refract's global
rule"). The unnamed stops are Stash's and the plugins': four buttons announce as
`button` with an empty name (the card's own favourite and the three
`ExternalLinkButtons` toggles) and the five rating stars all announce "4.8".
Both are already in the ledger from the studio page.

**Nothing accumulates on repeated flips.** Six real clicks on the photo tab:
the card subtree goes 141 to 256 on the **first** flip, which is refract.js
building the card's dossier face lazily, and then stays at 256 for all six, with
the document at 1,599 and the canvas and 41 scene cards unchanged. Not a leak.

---

## 5. Environment and instrument notes, not findings

- **stash-tv's `ConfigurePlugin`** is the `swallowed: 1` on every run, and the
  one `console.error` per load is Apollo complaining the guard swallowed it.
  `window.__consoleErrors` held exactly that one line on every run in this
  report and nothing else.
- **A curly apostrophe read through a pipe is not mojibake.** The return
  control's label came back with U+2019 rendered as the three Windows-1252
  characters that UTF-8 byte sequence decodes to, because the probe's output was
  piped through a Python reader using the Windows default encoding, and it cost a
  diagnosis: the deployed bundle carries the correct `e2 80 99`,
  Stash serves it as `text/javascript; charset=utf-8`, `document.characterSet`
  is `UTF-8`, and reading the label as codepoints gives
  `Back to Refract` U+2019 `s page`. Read codepoints, or set
  `PYTHONIOENCODING=utf-8`, before filing an encoding bug.
- **`pngsample.js` cannot read an icon.** It reported 1.00:1 for the photo tab's
  glyph in both modes, because its ground is the mode pixel and a 12 x 13 crop of
  a stroked icon over a blurred plate has 118 distinct colours and no dominant
  one. The numbers in N4 are from a colour histogram of the same crop instead.
- **The alias chips are not controls.** On 1358 at 390, all **12**
  `.refract-pr-alias-chip` elements are `SPAN` and **0** match `a[href]`,
  `button` or `[tabindex]`, so their 24px height is type, not a touch target.
  The control beside them is `button.refract-pr-alias-more` reading
  "Show all 12" at **73 x 44**, which clears the floor.
- **The Advanced Rating trigger's accessible description carries an em dash**:
  "Open Performer Ratings", an em dash, then "all criteria rated". The plugin's
  string, not Refract's, and rounds 4 and 5 both recorded it.
- **`.refract-pr-return` wraps its button.** The clickable element is
  `button.refract-pr-more` inside a full-width `div.refract-pr-return`, so a
  click at the wrapper's centre (x 800 at 1600) lands on the div and does
  nothing. That is a selector question and is not N1; N1 is measured at the
  **button's** own centre.
- **The sixth tab is `PerformerTagsOverhaul`'s** and leaves its panel behind, on
  the 1.24 page as well as this one.
- **`PROBE_KEYS=Tab` still does not advance focus past one stop in this rig**, so
  tab *order* through the band was inferred from DOM order and from the tally of
  focusables rather than walked. The in-card order was read from the DOM and
  cross-checked against Chrome's accessibility tree.
- **A hover coordinate read off the wrong run is a wasted run.**
  `PROBE_HOVER="1130,500"` is past the Stash ID pill's right edge (the pill is
  `[1002.7, 489.4, 78.8, 22]`), and it reported `:hover` false, which reads
  exactly like a rule that did not apply. The re-run at 1040 reported
  `:hover` true and the values in section 2. Take the coordinate from the same
  build's own box.

---

## 6. For the ledger

- **A new row, and it is the second instance of a class the ledger already
  names.** N1: the owned page's own return control is unpositioned and the
  theme's tier-lifted header card paints over it during the hand-over. The
  existing row "the theme's plugin-facing rules are scoped to `.refract-ph` and
  do not follow the owned band" is the same family read the other way: here it
  is the theme's markup reaching *into* the space the owned page's chrome
  occupies. Any owned page that draws its own chrome in the gutter above a
  handed-over Stash page needs a stacking position; only the performer page does
  today (`grep` finds `refract-pr-return` in `pages/` alone).
- **A new row: the card slot and Stash's card disagree at 600 after a widening
  resize.** N2. The 1.24 page does not, which makes it this bundle's.
- **The flip tab's glyph in light mode.** N4. Theme-wide, on
  `.refract-card-flip-btn`'s dark plate with `currentColor` ink; the owned page
  is where it is most visible because its photo tab never hides.
- **N4 of round 5 is still open and its row is accurate.** The grid strip's two
  decimals against Stash's one: 257 `4.75` / `4.8`, 265 `3.75` / `3.8`.
  `refract.js` did not change between the round-5 build and this one.
- **Lite and reduced transparency now disagree about this route.** Reduced
  transparency takes the document to **0** computed `backdrop-filter`
  declarations; lite leaves **2**, both inside `#performer-page` and both
  Stash's own chrome rather than the band: `BUTTON.dropdown-toggle.btn.btn-secondary`
  at `blur(14px)` and `DIV.pagination.btn-group` at `blur(24px)`. The new
  `01_tokens.css` block describes itself as "the strip lite mode applies", and
  it is now stricter than lite. One of the two should move.
- **`confirmFocus.ts` is one file again.** All four copies hash `3a108942e14f`,
  so the shared-confirmation row's "three one-file commits" item is done in the
  tree this deploy was built from. The rest of that row (Escape differing three
  ways across the owned surfaces, and who gets to pick the rule) is untouched
  and still open.
- **The `stash-perf-empty` row and the dash-strip row are still both true** and
  still one question: 513 and 970 draw three, 1358 two, 265 one, 257 none, 775
  no strip, and no rule in `css/` matches the class.

---

## 7. What I could not exercise, and why

- **A performer with a dedicated back photo.**
  `custom_fields: {field: "refract_back", modifier: NOT_NULL}` still returns
  count 0 on this library, so the override branch of `backPhoto.ts` was not
  reached. The global fallback is what every real performer here gets and it is
  what every number above measures.
- **A real save, delete, merge, auto tag or Stash-Box submission.** The guard
  refuses every mutation, so those were confirmed to open, to put exactly the
  right one operation on the wire, and never to complete.
- **Tab order through the band**, for the rig reason in section 5.
- **`Shift+Tab` inside the confirmation dialogs.** The shared probe's key step
  carries no modifier, and this lane wrote no private probe step. The forward
  direction is measured in full; the build log's reasoning about the backward
  one is still reasoning.
- **The expired rating window** (`r`, a pause, then a digit). `PROBE_KEYS`
  presses 250 ms apart, inside the window.
- **Rating systems other than stars.** This Stash is on stars, so round 5's N4
  is stars-only for the same reason it was.
- **Male-only read-outs.** The library holds no male performers by policy.
- **Seven of the eight accents.** The instance is on purple; light mode was
  measured genuinely on, in purple.
- **A Stash without the plugins.** Every measurement is against the user's live
  set. N1, N2 and N3 are not plugin-conditional; N1's severity is raised by the
  theme's tier flourish, which is Refract's own rather than a plugin's.
- **A real touch device.** Every 44px number is geometry.
- **A real window drag.** N2 is measured with `Emulation.setDeviceMetricsOverride`
  through the shared probe's `resize` step, which is the rig's only resize. A
  continuous drag passes through more widths than six and may behave differently.
