# Owned performer page: review round 4

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`, served by the user's real Stash
behind the auth proxy on `http://localhost:9998`.

`DEPLOYED_FROM.txt` tail reads `FULL TREE 5ce3b53 entity-pages (overseer,
v1.25.0 candidate after fix round 3) 2026-09-07 06:42`, parity 50/50, and the
deploy is that tree: `git show 5ce3b53:refract.js` and the deployed
`refract.js` both hash `ca92f4134aac` with carriage returns stripped, and
`pages/dist/refract-pages.js` matches at `fc8bbc242811`. The harness
fingerprint of `refract.js` plus every `css/*.css` was `c594d0baaf09` on every
run in this report and never changed mid-session. Branch `entity-pages` now
stands at `c41508d`; the two commits since `5ce3b53` are review documents
only, so the deployed tree is the current code.

Lane `review4-performer`, probe port 9247, own copies of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9247 and nothing else, plus a copy of `tools/measure/entity/` so `stamped.sh`
can find `pre-light.js`. No private copy of any probe step was written. Every
click below is a real `Input.dispatchMouseEvent` press and release, through
the shared probe's `PROBE_ACTIONS` `clickSel` step (which resolves the
element in the page and lets the browser's own hit testing decide what was
hit) or through `PROBE_DRAG`. Every hover is `PROBE_HOVER` or an actions
`move`. Every keypress is `PROBE_KEYS`. Every resize is `PROBE_RESIZE`.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js` and exactly one seed (`pre-own-on.js` / `pre-own-off.js`,
locked on `Storage.prototype`), with `pre-lite.js` or the two webgl seeds
added where the run needed them.

Nothing was written. After the whole matrix, `{ configuration { ui } }` on
:9998 holds 52 `refract` keys and not one `own*` or `webgl*` among them
(`refract.lightMode`, `refract.lightToggleNavbar` and `refract.liteMode` are
present and all read `"0"`, which is the user's own setting and not a preview
key). `findPerformer(id:265)` still reads `hair_color: "Black"` with
`updated_at 2026-08-14T18:11:45+01:00`, and 257 still reads `rating100: 95`,
`favorite: true`, `updated_at 2026-08-14T18:12:32+01:00`, after eight guarded
rating and favourite keypresses. The only unguarded write on any run is
stash-tv's `ConfigurePlugin`, which is the "swallowed: 1" the ledger records.
`C:\Users\ethork\.stash\plugins\` holds no `refract-*-dev` directory, so this
is the shipped bundle.

Entities: 257 (August Ames, rich, ranked, 3,710 characters of details, 17
tags, 262 scenes), 265 (Ai Uehara, ranked), 513 (Knkykttn97, one read-out
tile, unranked), 775 (Alehia, sparse), 970 (Miss Lith Toilet Clips, the
longest name in the library), 1358 (Cherry Kiss, twelve aliases, unranked).

---

## 1. Verdict

This switch is safe to ship as the default: all three of round 3's findings
are closed on my own numbers rather than the fix lanes', five cold loads and
five route round trips of 257 are identical to the node, five Edit-Cancel and
five More actions round trips of 265 end at 629 nodes with the Advanced
Rating button present every time, zero uncaught errors reach `window.onerror`
on any load, any hand-over or any of twelve resize sweeps, and no run touched
the database. What would embarrass the author first is that the band draws
Ascension's rank pill reading "Unranked" on exactly the performers whose
Ranking cell this page deliberately omits, because the theme's rule that
hides that pill is scoped to the patched band's class and never followed the
owned one, so a page whose own comment says the rank is "stated once" states
it twice on the ranked ones and contradicts itself on the rest. Second is
that the control round 3's fix restored on the way back is still missing for
the length of the hand-over: press More actions and Stash's own header comes
up without the Advanced Rating trigger the theme's identical header carries.

---

## 2. Re-verification of round 3

Round 3's three findings and its three carried items, by its own steps and
numbers. "My number" is my own measurement on this build.

| R3 | Finding | Status | What I measured |
|---|---|---|---|
| F1 | A hand-back lost the Advanced Rating control | **closed** | 265 at 1600 dark. Fresh: 629 nodes under `#performer-page`, `#perf-rating-trigger` present at `[1500.3, 220.6, 56.2, 24]`. Five Edit then Cancel round trips, both ends a real pointer click: **629/1, 629/1, 629/1, 629/1, 629/1**. Five More actions then return round trips: **629/1** five times, and no `.refract-pr-more` left behind. Every trip ends with one band, one `.refract-pr-host`, one `.refract-pr-stage`, one `.quality-group`, one `#performer-page`, 13 body children, no `.detail-header`, zero errors. The button works: after Edit and Cancel a real click on it opens `1600x1000` `.adv-rating-modal-overlay` reading "PERFORMER RATINGS 8 criteria · 0 rated · 8 unrated", `elementFromPoint` at its centre returns the overlay, zero errors, no mutation. **But see N2** |
| F1, the hand-over frame | The band leaves the document | **closed** | 265 at 1600 with Stash's edit form up: `.refract-pr` 0, `.refract-pr-band` 0, `.refract-pr-stage` 0, `#performer-page` 1 (Stash's), `.refract-pr-host` 1 (the `display: contents` address). Ascension's `#hon-battle-rank-badge` 1 and performerSource's two `.psrc-btn` are on Stash's own header, which is the trade the `display: none` attempt lost |
| F2 | The details disclosure's light hover dropped to 3.87:1 | **closed** | Rendered pixels, 257 at 1600x1400, real pointer on `.refract-pr-more` at (446, 975), ground read as the modal pixel of the control's own box inset 1px. Light: rest **11.20**, hover **9.98**. Dark: rest **7.35**, hover **6.62**, where before the hover did not move the ink at all. Ink is `color(srgb 0.317059 0.11 0.504706)` at rest and on hover in light and `rgb(192,132,252)` in dark, so the glaze is under an unchanged ink; the hover adds `rgba(147,51,234,0.08)` in light and `rgba(168,85,247,0.12)` in dark plus the underline. Box `[425.5, 964, 41.3, 21.9]` identical in all four states. **The sibling control has it too**: after a real More actions click, a real pointer move onto "Back to Refract's page" gives `hover: true`, the same unchanged ink, `rgba(147,51,234,0.08)` and the underline, measuring **8.89** in light against a `rgb(235,223,236)` ground |
| F3 | The card flip button was 29 x 42 | **closed** | `elementFromPoint` walked out from the control's centre until it stopped resolving to the button. `.refract-card-flip-btn` box is `[x, y, 27.9, 41.4]` at every width, unchanged, and its hit band is **46 x 46** at 1600, **47 x 46** at 807, **47 x 46** at 600 and **47 x 46** at 390. A real click on it throws nothing and leaves one `.refract-card-back` in the card |
| R1 F12 | 0 x 0 focus stops in Stash's `GridCard` | **still open, ledger, and the owned band is the better half** | 257 at 1600: the owned band holds 41 focusables of which **8** are zero-sized; the theme's own `.detail-header` for the same performer holds 52 of which **28** are. The document total is 1,084 focusables and 729 zero-sized, which is the injected scene-card popup chips the ledger already records |
| Ledger | Reveal control hover is a no-op in `pages/` | **closed**, and LEDGER.md already says so | The numbers above |
| Ledger | Performer card shows one dash per empty stat | **still true** | 513's strip reads `RATING - AGE - O COUNT - SCENES 124`, three `.stash-perf-empty` elements; 1358's reads `RATING - AGE 33 O COUNT - SCENES 6`, two; 775 draws no strip at all. The class is applied and nothing in `css/` matches it, which is the other open ledger row |

Tally: **three of three closed**, one of them with a residual beside it (N2);
three carried items, one closed, one still true, one still open and measured
better on the owned band than on the theme's.

### Rounds 1 and 2, spot-checked

| Item | Status | My number |
|---|---|---|
| R1 F1, ranking on unranked performers | closed, but see N1 | 775, 513 and 1358 draw no Ranking cell; 257 reads `SCENES 262 RANKING 15 of 492 ACTIVE 2013 to 2017`, 265 `SCENES 2 RANKING 98 of 492 ACTIVE 2011 to 2016` |
| R1 F3, read-out grid | closed | 257 at 1600: 14 tiles. No horizontal overflow at 1600, 1440, 968, 807, 600 or 390 on any of 257, 265, 513, 775, 970 or 1358, in either sweep direction |
| R1 F5, criterion tags as meters | closed | Eight `.refract-ph-cats__cell` and nine plain chips on 257, the same eight the theme's band draws |
| R1 F6, Escape closes the delete confirmation | closed | Real click on Delete at (1527, 125) gives one `.modal.show` reading "Delete August Ames? Delete Cancel" with focus on the dialog; a real Escape leaves zero modals, the band still 1002.6 tall, the button still present, zero errors |
| R1 F7, sparse performer | closed | 775: band 396.1 at 1600 and 809.8 at 390, no read-out plate, no strip, line reads "No details recorded yet. Edit adds them, and Auto tag looks for scenes that match this name." |
| R1 F8, details clamped with a way out | closed | `.refract-pr-details-body` clamp 6, height 126, scrollHeight 945. Real click on More: clamp `none`, height 945, label `Less`, `aria-expanded="true"`. Real click again: back to clamp 6, height 126, label `More`, `aria-expanded="false"`. 44 x 44 at 390, 44 x 45 band at 807 |
| R1 F9, More actions door | closed | Real click hands over to `detail-header full-width refract-ph refract-ph-hang`; a real click on "Back to Refract's page" (140.3 x 21.9 at `[39, 94.3]`) returns `owned: true` |
| R1 F10, alias disclosure under the floor | closed | 1358 at 390: "Show all 12", **73 x 44**, `aria-expanded="false"` |
| R1 F11, contrast | closed | Sixteen elements on 257 from rendered pixels at 1600x1400. Worst dark **5.32** (the standing label, 10.08px / 600), worst light **6.50** (the standing tail). Full table in section 4 |
| R1 F12, type pairs | closed | The band's own markup uses **seven** size/weight pairs at 1600 and the **same seven** at 390: 28/600, 21/600, 14/400, 12.25/600, 11.2/600, 11.2/500 and 10.08/600 uppercase. The band holds two more and neither is the page's: performerSource's `9.56/600` image-dimension text and Advanced Rating's `0/500` star glyph. Counting the page card, Ascension's island and the particles the raw total is 22 |
| R2 N1, name clipped at 390 with no `title` | closed | 970 at 320: name 231 wide, `scrollWidth` 257, truncated, `title="Miss Lith Toilet Clips"`. Launched at 320 and resized to 1600 through `PROBE_RESIZE`: 257 wide, not truncated, `title` **null**. Launched at 1600 and resized to 320: 231, truncated, `title` back. The measure survives the standby gate |
| R2 N4, uncaught ResizeObserver error | closed | Twelve sweeps (six entities, both directions, 1600 / 1440 / 968 / 807 / 600 / 390): `__errs` empty on all twelve, `documentElement.scrollWidth - innerWidth` zero on all twelve |
| R2 N5, lite left the band blur in place | closed | 257 at 1600 with `refract.liteMode` seeded and locked: `.refract-pr-blur` computes `filter: none`, `opacity: 0.35`, `transform: none`, and backdrop-filter expressions under `#performer-page` fall to **6** from 146 |
| R2 N6, controls under the 44px floor | closed | At 807, 600 and 390 every control the page draws bands at least 44 on both axes: `.refract-pr-edit` 45 x 45, `.refract-pr-delete` 60 x 45, `.refract-pr-favourite` 45 x 45, `.refract-pr-more` 44 x 45 at 807 and 45 x 45 at 600 and 390, `.refract-pr-sid-pill` 80 x 45, the widest tag chip 70 x 45, `.refract-card-flip-btn` 47 x 46 |
| R2 N7, Stash ID pill hover | closed | Real pointer at (1042, 500), 257 at 1600. Dark: fill `rgba(255,255,255,0.05)` to `rgba(255,255,255,0.08)`, rim `0.12` to `0.22`. Light: fill to `rgba(0,0,0,0.1)`, rim to `rgba(0,0,0,0.18)`. Ink and decoration unchanged in both |
| R2 N8, the settings row's help text | closed | `refract.js:3305` reads "Refract draws the performer page instead of restyling Stash's. Stash's own details collapse and blurred background image stop applying here. Edit hands the page over to Stash's own form and takes it back when the form closes. Takes effect the next time you open a performer." Sentence case, no em dash |
| Cross-lane, WebGL grids | not reproduced | `refract.webglSceneGrid` and `refract.webglEntityGrids` both seeded on: band `[27, 76.8, 1546, 1002.6]`, 14 tiles, 8 meters, 9 chips, 6 tabs, the Advanced Rating button present, zero errors. The node count falls to 1,031 because the scene list is a canvas |

---

## 3. New findings, ranked by how often a user would hit them

### N1. The band draws Ascension's rank pill, and on an unranked performer it says the one thing the page decided not to say

**Steps.** 1600 x 1000, dark or light, `/performers/513` (or 1358, or 775).
Look at the rating row, to the right of the stars.

**What happened.** `#hon-battle-rank-badge` is inside `.quality-group`,
painted, and reads "Unranked":

| | Owned page | Theme's page, same performer |
|---|---|---|
| Badge box | `[1474.1, 166.8, 82.4, 32.9]` | `[0, 0, 0, 0]` |
| Computed `display` | `flex` | **`none`** |
| `elementFromPoint` at its centre | `SPAN.hon-rank-text` | the body |
| Rendered text | `Unranked` | not rendered |
| `.quality-group` box | 306.6 x **32.9** | 208.7 x **24** |

Identical in light (badge `[1474.1, 166.8, 82.4, 32.9]`, group 308.6 x 32.9)
and on 1358. The band's own standing row on those performers reads
`SCENES 124` and `SCENES 6 ACTIVE 2011 to now`: no Ranking cell, which is
round 1's finding F1 being honoured. So the page omits the rank, and a pill
eight pixels to the right of the stars announces "Unranked" anyway. On the
ranked performers the id lands on the page card's compact badge instead
(257 `[365.2, 559.6, 30.1, 11.6]` reading "15", 265 `[357.6, 559.8, 32.2,
11.2]`), so there the same fact is drawn twice: once as `RANKING 15 of 492`
in the standing row and once as a numeral on the card.

**Why, on the evidence.** `08_misc_mid.css:8031` is
`body.stash-liquid-glass #performer-page .refract-ph .quality-group
.hon-battle-rank-badge { display: none !important }`. `.refract-ph` is the
patched band's class. The owned band is `.refract-pr`, and nothing in
`pages/src/styles/` matches `hon-` at all, so the rule the theme wrote for
exactly this never followed the page that replaced it.

**What should happen.** `StandingRow.tsx` says it in its own comment: "the
rank inside a plugin's badge... Stated once, in words, at the top of the
record." The owned band should hide that badge for the same reason the
patched band does, and then the standing row is the only statement of the
rank, including its deliberate silence on the unranked.

**Frequency.** Every performer page load for anyone running Ascension, with
no interaction at all, and it is worst on the unranked ones, which on this
library is most of them.

**Rule.** P3 (a read-out that says "Unranked" beside a row that decided not
to is decoration that encodes nothing), 6.20, and the review template's rule
that every difference from the theme's version is a documented decision or a
finding. `docs/briefs/owned-pages/BUILD_LOG.md` does not mention it.

**Fix.** Build, one selector in `pages/src/styles/`.

---

### N2. During a hand-over the Advanced Rating button is missing from a header that carries it on the theme's page

**Steps.** 1600 x 1000, dark, `/performers/265`. Click **More actions**. Look
at the rating row of the Stash header you were just handed. Same for
**Edit**.

**What happened.** Measured in the same run as the hand-back, with real
pointer clicks:

| State | Header class | `.quality-group` | `.rating-stars` | `#perf-rating-trigger` |
|---|---|---|---|---|
| Owned page, More actions door | `detail-header full-width refract-ph refract-ph-hang` | 1 | 1 | **0** |
| Owned page, Edit form up | `detail-header edit full-width refract-pe` | 1 | 1 | **0** |
| Theme's page at rest | `detail-header full-width refract-ph refract-ph-hang` | 1 | 1 | **1** |
| Theme's page, Edit form up | `detail-header edit full-width refract-pe` | 1 | 1 | **1** |

The header class strings are identical between the first and third rows: the
owned page hands the user the same header the theme's page shows all the
time, and on the owned page it is missing the trigger. It comes back on the
return click (629 nodes, button present, five times out of five), so this is
the remaining half of round 3's F1 rather than a new mechanism: the plugin's
node travels with the standby stage out of the document, and Stash's own
`.quality-group` is a fresh one the plugin never re-polls because
`onLocationChange` compares `window.location.pathname` against its own
`lastPath` and a hand-over changes neither.

**Frequency.** Every Edit and every More actions, which is the first control
in the action row and the key bound to `e`. It lasts as long as the form or
the door is open.

**What should happen.** P6: the More actions door exists precisely so that
Stash's own controls stay reachable, and a plugin's control on that header is
one of them. The build log argues at length, correctly, that a hidden copy
costs Stash's header three controls for the length of the hand-over; it does
not record that the lifted copy costs it one.

**Rule.** P6, and 10.3's "Survives every third-party plugin element being
absent" read the other way round. Plugin-conditional by definition, so this
may be the shared standby module's problem rather than this lane's; the
ledger row about teaching four more pages the same hand-back is where the
answer belongs.

**Fix.** Build, and probably not in this page: the standby stage could leave
the injected node on Stash's group on the way out, or the shared module could
carry one contract for all five pages.

---

### N3. The read-out drops the imperial weight Stash's own themed page still shows, and the reason recorded for it is only true of height

**Steps.** 1600 x 1000, dark, `/performers/257`. Compare the Weight tile with
the same row on the theme's page.

**What happened.** Rendered text, `innerText`, so hidden halves do not count:

| | Owned page | Theme's page |
|---|---|---|
| Height | `HEIGHT 167 cm` | `HEIGHT 167 cm` |
| Weight | `WEIGHT 52 kg` | `WEIGHT 52 kg 115 lb` |

`pages/src/performer/format.ts` says "Imperial height and weight are
deliberately absent. Stash renders both and the theme hides them
(`08_misc_mid.css`: `.height-imperial { display: none }`)". The citation is
real and it covers height only: `grep` finds one `height-imperial` rule in
`css/` and no `weight-imperial` rule anywhere, which is why the theme's page
renders `115 lb` and the owned page does not. Round 3 recorded this as
consistent on both pages; it is not.

**Frequency.** Every performer with a weight recorded, which is most of the
ones with a read-out at all.

**What should happen.** One answer for both surfaces. Either the tile carries
the imperial half the way the theme's row does, or the theme hides the
imperial weight the way it hides the imperial height, so that switching the
page on does not quietly remove a fact.

**Rule.** P6 and the review template's inventory step. The decision itself is
defensible under 3.5 rule 2; the premise it was written on is wrong, which is
what makes it a finding rather than a documented difference.

**Fix.** Design ruling first, then one line wherever it lands.

---

## 4. What passed

Do not re-verify these.

**Stability.** Five cold loads of 257 at 1600 dark are identical to the node:
4,027 nodes under `#performer-page`, band `[27, 76.8, 1546, 1002.6]`, 14
tiles, 8 meters, 9 tag chips, 1 alias row, 6 tabs, 1 extension island, 1
Stash ID pill, the Advanced Rating button present, 11 captured log lines,
`swallowed: 1`, zero errors, no horizontal overflow, five times out of five.
Five route round trips (a real click on the navbar's `/performers` link, then
`history.back()`) end at 4,027 nodes with one band, one host, one stage, 13
body children and zero errors at every one of the five, and the list route in
between holds zero bands and zero stages, so nothing is left behind either
way.

**Widths.** Twelve `PROBE_RESIZE` sweeps: 257, 265, 513, 775, 970 and 1358,
each swept 1600 to 390 and 390 to 1600 through 1440, 968, 807 and 600. Zero
errors and zero horizontal overflow at every step of every sweep, and both
directions land on the same numbers (257 band 2192.4 at 390 and 1002.6 at
1600, 265 1545.6 and 601.3, 513 797.8 and 574.6, 775 809.8 and 396.1, 970
1119.2 and 574.6, 1358 1206.9 and 574.6). Fourteen tiles, six tabs and the
Advanced Rating button are present at both ends of every sweep.

**Tabs.** Scenes to Galleries to Images to Groups to Appears With and back,
each a real click on the link scrolled into view: URL correct at every step,
`owned: true` at every step, Stash's toolbar present at every step, the
Advanced Rating button present at every step, zero errors, node counts 4,027
/ 557 / 555 / 515 / 2,021, which are round 3's.

**The keyboard, with real keys, on the user's own Stash.** On 257: `r` `3`
fires exactly one `PerformerUpdate {id:"257", rating100:60}`; `r` `0` sends
`rating100:null`; `r` `5` sends `100`; `f` sends `favorite:false`; `e` hands
over to `.detail-header.edit` with 46 inputs and fires nothing; `c` keeps the
Scenes tab; `m` goes to `/performers/257/groups`; `,` is inert; `g` is dead,
which is round 3's environment note holding. Every one of those is one
mutation, every one refused by the guard. **The claim is released on the way
over**: with Stash's edit form up, and with the More actions door up, `r` `3`
fires exactly one `PerformerUpdate` and not two, so the page and Stash never
both answer the same key.

**Focus.** A `2px solid rgb(192,132,252)` outline at `2px` offset, matched by
`:focus-visible` after a real Tab, on the Edit button, Delete, the
`.refract-pr-more` disclosure, the Stash ID pill, a `.psrc-btn`, the
favourite button, the card flip button, a tab link and the Advanced Rating
trigger. Three of them also carry the house accent shadow ring
(`rgba(168,85,247,0.15)` at 2px, and the tab link a 14px glow).

**Contrast, from rendered pixels**, 257 at 1600x1400, ground read as the
modal pixel of each element's own box inset 1px:

| element | size / weight | dark | light |
|---|---|---|---|
| name | 28 / 600 | 12.96 | 14.31 |
| standing label | 10.08 / 600 | **5.32** | 6.53 |
| standing value | 21 / 600 | 12.06 | 14.38 |
| standing tail | 14 / 400 | 5.76 | **6.50** |
| alias chip | 11.2 / 500 | 10.43 | 12.73 |
| tile label | 10.08 / 600 | 6.17 | 6.90 |
| tile value | 14 / 400 | 15.53 | 16.42 |
| meter label | 10.08 / 600 | 6.19 | 6.72 |
| meter value | 11.2 / 600 | 7.21 | 10.25 |
| details body | 14 / 400 | 16.38 | 15.91 |
| More | 12.25 / 600 | 7.35 | 11.20 |
| Stash ID pill | 11.2 / 500 | 6.13 | 9.78 |
| tag chip | 11.2 / 500 | 14.21 | 13.57 |
| Edit | 12.25 / 600 | 6.02 | 10.83 |
| Delete | 12.25 / 600 | 8.12 | 9.16 |
| active tab | 11.2 / 600 | 6.70 | 9.98 |

**Degrading in tiers.** Reduced motion takes animations under
`#performer-page` from 69 to **0** (round 3 read 1). Reduced transparency
takes the band blur to `filter: none`, `opacity: 0.35`, `transform: none`.
Lite does the same and also takes backdrop-filter expressions under the page
from 146 to **6**. Both media features together give animations 0 and the
blur off with no interaction between them. The 146 expressions that survive
reduced transparency alone are not this surface's: the theme's own page reads
150 in the same condition.

**Selection mode inside a tab panel.** A real click on the first scene card's
checkbox, scrolled into view first, checks it (`input:checked` 1), leaves the
page owned with its band intact and throws nothing.

**Inventory against the theme's page on 257**, field by field: gender, age
(as `AGE AT DEATH`), death date (as `DIED`), country, ethnicity, hair colour,
eye colour, height, weight (see N3), measurements, breast type, tattoos,
piercings, Stash IDs (one pill linking to the StashDB performer, where the
theme renders the endpoint name twice), details, the eight criterion meters
and the nine plain chips (the seventeen tags), career length (as the standing
row's `ACTIVE 2013 to 2017`), and Ascension's Match History and Past Matchups
inside `.refract-pr-extension`. The read-out grid replaces Stash's collapse,
which the settings row's help text says.

**Card anatomy.** The page card is Stash's own `PerformerCard` inside
`.refract-pr-card` (`.refract-pr-card .performer-card` count 1), so the
customiser's `.performer-card`-scoped rules reach it, including
`16_playing_card.css:1993`, which is the tripled `refract-pc-hide-back` rule
covering the flip control the page card draws.

**Accessible names**, read from Chrome's tree over CDP. The page names its
own controls: "Edit", "Auto tag", "More actions", "Delete", "More", "Flip
card", "Remove from favourites", "stashdb.org" (with the UUID as the
description), "Better image… 3598x3328" and "Back image… default" with their
own descriptions. The unnamed stops on the surface are Stash's and the
plugins': the three `ExternalLinkButtons` dropdown toggles announce as
`button` with an empty name and the five rating stars all announce as "4.8",
both of which the ledger already records from the studio page.

---

## 5. Environment, not findings

- **The sixth tab is a plugin's and it leaves its panel behind.** On this
  Stash `PerformerTagsOverhaul` adds an "Edit Tags" tab. Visiting it and
  going back to Scenes leaves `#performer-page` at **13,624** nodes instead
  of 4,027. The theme's page reads **13,641** through the same three clicks,
  so it is the plugin's panel and not the owned page's.
- **`history.back()` from a tab route invalidates the CDP execution
  context** in this rig, because Stash's tab links replace rather than push
  and the entry underneath is the document `probe.js` booted. Browser back
  from a route the user actually pushed does work and is measured above.
- **The Advanced Rating trigger's own `title` carries an em dash**, between
  "Open Performer Ratings" and "8 criteria to rate". It is the plugin's
  string, not Refract's, and it is in the accessible description of a control
  on this band.
- **stash-tv's `ConfigurePlugin`** is the "swallowed: 1" on every run.

---

## 6. For the ledger

- **A new row, or an amendment to the two hand-over rows: the theme's
  plugin-facing rules are scoped to `.refract-ph` and do not follow the owned
  band.** Measured on the Ascension rank badge (N1), where the consequence is
  visible on every unranked performer. Whoever writes the shared standby
  module should sweep `#performer-page .refract-ph` for the rules that are
  about a plugin rather than about Stash's own markup; the rest of the 112
  are correctly dead, because the markup they style is what the owned page
  replaced.
- **The hand-back row should say that the hand-over itself still loses the
  plugin's node** (N2). The row currently records the cure and the
  `display: none` trade; it does not record that the lifted stage costs
  Stash's own header the injected control for the length of the hand-over.
  All five owned pages will inherit whichever answer is chosen.
- **"One veil token for the four bands" is five.** `pages/src/styles/pages.css`
  writes `.refract-pr-veil` as two literal `rgba(10,10,10,...)` stops with a
  third in `responsive.css` for light, beside the four named tokens the row
  already lists.
- **"The owned pages disagree about how a hand-over ends" is still true.**
  Real Escape on the performer page's More actions door leaves the user
  handed over: `owned: false`, band 0, the return control still up, no error.
  The tag and group pages return on Escape.
- **"The owned pages disagree on the weight of a text disclosure" is still
  true.** `.refract-pr-more` computes `12.25px / 600` against the other three
  pages' `--fs-sm` / 500.
- **The dash strip and `stash-perf-empty` are one question.** 513 draws three
  `.stash-perf-empty` elements and 1358 two, and no rule in `css/` matches
  the class, so the two rows should be closed together.
- **`format.ts`'s note about imperial units should be corrected whichever way
  N3 is ruled**, because it cites a rule that only covers height.

---

## 7. What I could not exercise, and why

- **Browser back and forward across a hand-over, and back across a tab
  change.** `history.back()` from a tab route destroys the execution context
  in this rig (section 5). Back from a route the user pushed was exercised
  and is correct.
- **The expired rating window** (`r`, a pause, then a digit). `PROBE_KEYS`
  presses 250 ms apart, which is inside the window, and the shared probe has
  no way to hold a gap between two keys.
- **Rating systems other than stars.** This Stash is on stars, so the decimal
  path through `useRatingKeybinds` was not reached.
- **A real save, delete, merge or Stash-Box submission.** The guard refuses
  every mutation, so those were confirmed to open and to fire exactly one
  swallowed operation, not to complete.
- **Male-only read-outs.** The library holds no male performers by policy.
- **Seven of the eight accents.** The instance is on purple; light mode was
  measured genuinely on, in purple, through `entity/pre-light.js`.
- **A Stash without the plugins.** Every measurement is against the user's
  live set. N1 and N2 are both plugin-conditional by definition; N1's cure is
  not, and costs a Stash without Ascension nothing.
- **A real touch device.** Every 44px band is `elementFromPoint` geometry.
- **The card's flip animation.** The click lands, one `.refract-card-back`
  exists afterwards and nothing throws; I did not confirm the two-phase
  rotation frame by frame, which is the card recipe's rather than this
  page's.
