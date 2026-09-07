# Owned performer page: review round 3

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\` (`DEPLOYED_FROM.txt` tail
`FULL TREE 8596f2a entity-pages (overseer, v1.25.0 candidate after fix
round 2) 2026-09-07 04:35`, parity 50/50; `refract.js` sha256 prefix
`230306e40c49`, 1,062,192 bytes; the harness fingerprint of `refract.js`
plus every `css/*.css` was `cf42ddf8e881` on every run in this report and
never changed mid-session). Branch `entity-pages` now stands at `875d014`;
`git diff --stat 8596f2a..875d014` is one line of
`docs/briefs/owned-pages/LANE_TEMPLATE.md`, so the deployed tree is the
current code.

Lane `review3-performer`, probe port 9247, own copies of `tools/measure/probe.js`
and `stamped.sh` with 9223 changed to 9247 and nothing else, plus a copy of
`tools/measure/entity/` so `stamped.sh` can find `pre-light.js`. Every
interaction below that is called a click was `PROBE_DRAG="x,y,0,0,2"`, which is
a real `Input.dispatchMouseEvent` press and release; every hover was
`PROBE_HOVER`; every keypress was `PROBE_KEYS`; every resize was
`PROBE_RESIZE`. No private copy of any of those steps was written. Where a
run needed a form open before the real click could land on Cancel or Save, a
setup prescript opened it and the control under test still took the real
pointer; the control run without that pointer click is included so the cause
is visible.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js` and exactly one seed (`pre-own-on.js` / `pre-own-off.js`,
locked on `Storage.prototype`), with `pre-lite.js` or the webgl seeds added
where the run needed them.

Nothing was written. The one entity mutation any run fired was the guarded
Save in the N2 re-verification, refused by the guard:
`findPerformer(id:265)` still reads `hair_color: "Black"` with
`updated_at 2026-08-14T18:11:45+01:00`. After the whole matrix,
`{ configuration { ui } }` on :9998 holds 52 `refract` keys and not one
`own*` or `webgl*` among them, and no `lightMode` or `liteMode`. The only
other swallowed write on any run is the stash-tv `ConfigurePlugin` the
ledger records. The six dev plugins the ledger warned about are gone from
`C:\Users\ethork\.stash\plugins\`, so this is the theme's own bundle.

Entities: 257 (August Ames, rich, ranked, 3,710 characters of details, 17
tags, 262 scenes), 265 (Ai Uehara, ranked), 513 (one read-out tile), 775
(Alehia, sparse), 970 (Miss Lith Toilet Clips, the longest name in the
library), 1358 (Cherry Kiss, twelve aliases, unranked).

---

## 1. Verdict

This switch is safe to ship as the default: all eight of round 2's findings
are closed on my own numbers rather than the fix lane's, the twelve round-1
findings still hold, five cold reloads of 257 are identical to the node,
zero uncaught errors reach `window.onerror` on any load or any resize sweep
in either direction, and no run touched the database. What would embarrass
the author first is that the new return from Edit is the very thing that
loses a control: coming back from Stash's form, or from the More actions
door, drops the Advanced Rating button out of the band and it does not come
back until the route changes, on a page whose eight criterion meters are
that same plugin's data, while the theme's own version of the page keeps the
button through the same round trip. Second is that the details disclosure's
light-mode hover takes its ink from 11.22:1 to 3.87:1 in rendered pixels,
which is the ledger's "reveal control hover" row turning out to be a
contrast failure rather than a no-op.

---

## 2. Re-verification of round 2

Round 2's eight findings, by its own steps and numbers, plus the three items
it carried forward. "My number" is my own measurement.

| R2 | Finding | Status | What I measured |
|---|---|---|---|
| N1 | Name clipped at 390, no `title` | **closed** | 257 at 390 dark: name 167.6 wide, `scrollWidth` 168, not truncated, no `title`; the title row is 301 x 83.9 with `flex-wrap: wrap`, the name on line one and `.refract-pr-name-icons` (186.5 x 44) on its own line at y 385.9; name box centre 195.0 against a row centre of 195.0. Computed style is `flex: 0 0 auto`, `min-width: 0px`, `max-width: 100%`, so there is no width in the rule. No horizontal overflow |
| N1 backstop | `title` only when clipped | **closed** | 970 at 320: name 231 (the whole row), `scrollWidth` 257, truncated, `title="Miss Lith Toilet Clips"`. Across a real `PROBE_RESIZE` in both directions: launched at 320 and resized to 1600 the name is 257 wide, not truncated, `title` **null**; launched at 1600 and resized to 320 it is 231, truncated, `title` back. Zero errors on both, no overflow at either end |
| N2 | Edit then Cancel stranded the user | **closed, but see F1** | 265 at 1600, real pointer click on Edit at (982, 125): `owned: false`, `detail-header edit full-width refract-pe`, 35 inputs, Cancel at (1442, 272). Real pointer click on Cancel: **`owned: true`, band 1546 x 600.8, no `.detail-header` at all**. The control run, same setup with the pointer click removed, ends `owned: false` with the edit header still up, so the click is the cause and not the settle |
| N2 Save | The guarded Save returns too | **closed** | Same page, one character appended to `hair_color` through the native setter so Stash enables its own Save (measured `disabled: true` before, `false` after), then a real pointer click on Save at (1511, 272): `swallowed: 2`, the second being `PerformerUpdate {input:{id:"265", name:"Ai U…"}}`, and the page ends `owned: true` with the band back. Database after: `hair_color "Black"`, `updated_at 2026-08-14T18:11:45+01:00` |
| N3 | Meter value nearer the next label | **closed** | 257 at 1600, ink to ink on the same line, all eight cells: gap to its own value 5.6, 5.6, 5.6, 5.5, 5.6, 5.6, 5.5, 5.6; gap to the next cell's label 85.3, 19.9, 56.5, next row, 77.4, 52.2, 40.0, last. The wrapped cell (Energy & Presence, two label lines) reads 5.5 to its own figure on the label's last line, which is the case the box model could not see. Strip `column-gap: 14px`, `row-gap: 10.5px`, `margin-left: 5.6px` on every value. **Theme's own page, switch off, same performer**: 5.6 inside every cell against 14.1 to 69.4 between, nine tracks, so the shared recipe carries the fix |
| N4 | Uncaught ResizeObserver error | **closed** | 1358, plain load, dark, six seconds of settle: `__errs` empty (switch off: also empty). 257 through 1440, 968, 807, 600, 390: **0**. 257 through 390, 600, 807, 968, 1440, 1600 the other way: **0**. 265, 513, 775, 1358 through the same five-step sweep: 0 each, no horizontal overflow at any step |
| N5 | Lite left the band blur in place | **closed** | 257 at 1600 with `refract.liteMode` seeded and locked: `.refract-pr-blur` computes `filter: none`, `opacity: 0.35`, `transform: none`, element 1666 x 1123, and backdrop-filter expressions under `#performer-page` fall to **6**. Same run with lite off: `blur(52px) saturate(1.18)`, opacity 1, `matrix(1.14, 0, 0, 1.14, 0, 0)`, 1899 x 1280, **146** |
| N6 | Two controls under the 44px floor | **closed** | Hit-tested with `elementFromPoint`, the control scrolled to the middle of the viewport first. 257 at 807, 600 and 390, identical at all three: `.refract-pr-sid-pill` box 78.8 x 22, band **45 x 80**; widest tag chip box 87.2 x 19.7, band **45 x 88**; narrowest tag chip box 43.1 x 19.7, band **45 x 45**. At 1600 the same three probe 23, 21 and 21 tall, so the floor really is a narrow-window rule. Tag row pitch 61 to 62 at every narrow width, and **no band overlaps any other interactive element** in the band at 390 or 807 (checked against all ten targets) |
| N7 | Stash ID pill had no hover state | **closed** | Real pointer at (1042, 500), 257 at 1600. Dark: fill `rgba(255,255,255,0.05)` to `rgba(255,255,255,0.08)`, rim `0.12` to `0.22`, `:hover` reported true. Light: fill `rgba(0,0,0,0.067)` to `rgba(0,0,0,0.1)`, rim `0.1` to `0.18`. Ink and text-decoration unchanged in both, which is the recipe |
| N8 | Help text described half the bargain | **closed** | `#plugin-refract-own-performer-page` renders, live on `/settings?tab=interface`: "…Edit hands the page over to Stash's own form and takes it back when the form closes. Takes effect the next time you open a performer." No em dash in the row's text, sentence case |
| R1 F12 focus | 0 x 0 focus stop in Stash's `GridCard` | **still open, ledger** | Unchanged, and correctly filed as Stash's markup |
| Ledger | Reveal control hover is a no-op in `pages/` | **still open and understated, see F2** | Dark: ink `rgb(192,132,252)` at rest and on hover, only the underline appears. Light: ink goes from `color(srgb 0.317 0.11 0.5)` to `rgb(168,85,247)`, which is 11.22:1 to **3.87:1** in rendered pixels |
| Ledger | Performer card shows one dash per empty stat | **still true** | 513's strip reads `RATING - AGE - O COUNT - SCENES 124`, three dashes beside one real count; 775 draws no strip at all |

Tally: **eight of eight closed**, one of them with a regression beside it
(F1); two carried items still open, one of which is worse than its ledger
row says (F2).

### Round 1, spot-checked

| R1 | Status | My number |
|---|---|---|
| F1 ranking on unranked performers | closed | 775, 513 and 1358 draw no Ranking cell; 257 reads `RANKING 15 of 492`, 265 `RANKING 98 of 492` |
| F3 read-out grid | closed | 257 at 1600: 14 tiles, no row short, no horizontal overflow at 1600, 1440, 968, 807, 600 or 390 on any of the five entities |
| F4 performerSource floating | closed | Both `.psrc-btn` controls compute `position: static` inside `.psrc-wrap`, inline in the action row at every width, sixth and seventh of the row's six labelled controls |
| F5 criterion tags as meters | closed | Eight meters and nine plain chips on 257 |
| F6 Escape closes the delete confirmation | closed | Real click on Delete at (1527, 125): one `.modal.show` reading "Delete August Ames? Delete Cancel". Real Escape key: zero modals, band still 1002.6, zero errors |
| F7 sparse performer | closed | 775: band 396.1 at 1600, no read-out plate, `data-shot` absent, empty-state line reads "No details recorded yet. Edit adds them, and Auto tag looks for scenes that match this name." |
| F8 details clamped with no way out | closed | `.refract-pr-details-body` clamp 6, height 126, scrollHeight 945. Real click on More at (446, 975): clamp `none`, height 945, label `Less`, `aria-expanded="true"`. At 390 the control is 44 x 44 |
| F9 More actions door | closed | Real click on More actions at (1131, 125) hands over; real click on "Back to Refract's page" at (109, 105) returns `owned: true`. **But see F1** |
| F10 alias disclosure under the floor | closed | 1358 at 390: "Show all 12", 73 x 44, `aria-expanded="false"`, 12.25px / 600 |
| F11 contrast | closed | Rendered pixels, 257 at 1600, ink composited on the modal ground inside the box and on the strips immediately above and below it. Worst dark **4.87** (standing label, ground read above the box), worst light **5.88**. Every other reading 5.09 to 16.40 dark and 5.94 to 16.35 light across 257, 265, 513, 775 and 1358. The standing label really does ride the portrait, as the fix lane said: it reads 4.87 to 6.25 in dark depending on which performer and which sample strip |
| F12 type pairs | closed | The band's own markup on 257 uses 10.08/600 uppercase, 11.2/500, 11.2/600, 12.25/600, 21/600 and 28/600, plus the card's own scale. The thirty stray sizes a naive sweep finds inside `.refract-pr-band` are `.refract-heart-twinkle` particles at randomised sizes, not type |
| Cross-lane, WebGL grids | not reproduced | `refract.webglSceneGrid` and `refract.webglEntityGrids` both seeded on: Scenes (1 canvas) to Galleries (0) to Scenes (1) to Appears With (0) to Scenes (1), `owned: true` at every stop, zero errors |

---

## 3. New findings, ranked by how often a user would hit them

### F1. Coming back from a hand-over loses the Advanced Rating control until the route changes

**Steps.** 1600 x 1000, dark, `/performers/265`. Click **Edit**. Click Stash's
**Cancel**. Look at the header for the star button that opens the rating
modal. Same result from Edit then **Save**, and from **More actions** then
**Back to Refract's page**.

**What happened.** Node counts under `#performer-page`, all with real pointer
clicks:

| State | Nodes | `#perf-rating-trigger` |
|---|---|---|
| Owned page, fresh | 629 | present, reads `★8` |
| After Edit and Cancel | **623** | **absent** |
| After More actions and Back | **623** | **absent** |
| Theme's page, switch off, after Edit and Cancel | 628 | **present** |

The six nodes are exactly the plugin's: `button.adv-rating-btn`,
`span.adv-rating-btn-badge`, `span.adv-rating-btn-plus`,
`span.adv-rating-btn-star` and one `svg` with its `path`. Nothing else in the
band differs: the action row still has its six controls, all six tabs are
there, the read-out is unchanged and no node is left at body level.

**Why, on the evidence.** `advancedPerformerRating/performer-rating-ui.js`
injects into `.quality-group .rating-stars` and re-injects only on
`PluginApi.Event` `stash:location` when `location.pathname` has changed
(`onLocationChange`, lines 206 to 223). On the theme's page the injected node
survives because Stash keeps its view header mounted while the edit form is
up. On the owned page the band unmounts on the way out and a fresh
`.quality-group` mounts on the way back, so the plugin's node is destroyed and
the path never changed, so nothing re-polls.

**It recovers, silently and only on a navigation.** Same run, after Cancel:
click the Galleries tab and the button is back (`/performers/265/galleries`,
present); click Scenes and it is still there, 629 nodes again. So the user
sees a control vanish and reappear for no reason they can name.

**Frequency.** Every user of this plugin who opens Edit or More actions, which
on this instance is the user whose library the eight criterion meters in this
very band come from. `e` is bound to Edit, and Edit is the first control in
the action row.

**What should happen.** A hand-back restores the page it handed over,
including whatever a plugin had put on it. Refract owns the unmount and the
remount, so the cure is Refract's: the band's mount is the moment to let the
`stash:location` listeners run again, or to give the plugins the same signal a
route change gives them. Refract must not own the plugin's state (P4), only
give it the chance it already knows how to take.

**Rule.** P6 ("Nothing Stash could do before a redesign may become impossible
after it", and it could do this before), 10.3's "Survives every third-party
plugin element being absent" read the other way round, and the review
template's rule that every difference from the theme's version is a
documented decision or a finding. The build log does not mention it.

**Fix.** Build.

---

### F2. The details disclosure's light-mode hover drops to 3.87:1

**Steps.** 1600 x 1400, **light**, `/performers/257`. Move a real pointer onto
the **More** control under the details paragraph.

**What happened.** Rendered pixels, the control's own ink composited on the
ground read inside its box and on the strips above and below it:

| | Rest | Hover |
|---|---|---|
| Light | 11.22 / 11.12 / 11.22 | **3.87 / 3.84 / 3.87** |
| Ink | `color(srgb 0.317059 0.11 0.504706)` | `rgb(168, 85, 247)` |

The control is 12.25px at weight 600, so 4.5:1 is its floor and the hover is
below it. Dark is not affected: the ink is `rgb(192,132,252)` at rest and on
hover, and only the underline appears, which is the "no-op" the ledger
already describes.

**Where else it lands.** `.refract-pr-more` is also the class on "Back to
Refract's page", so the More actions door's return control has the same hover.

**What should happen.** A hover may not take a control below the contrast
floor. The tag and group pages took the house glaze (`--accent-tint` under an
unchanged `--accent-ink`) for exactly this; this page and `pages-studio/` did
not.

**Rule.** 3.9 and 10.3's contrast-as-a-number check, and 6.5: a hover is
feedback, not a downgrade.

**Fix.** Design is already decided elsewhere; this is one rule, and it is the
ledger row "The reveal control's hover is a no-op in `pages/` and
`pages-studio/`" with a number attached. The row understates it: in light it
is not a no-op, it is a failure.

---

### F3. The card flip button is Refract's own control and is outside the page's floor list

**Steps.** 390 x 844, `/performers/257`. Measure the flip control on the header
card.

**What happened.** Box 27.8 x 41.2, hit band **29 x 42** by `elementFromPoint`,
identical at 1600. `title="Flip card"`. It is `.refract-card-flip-btn`, drawn
by the theme, and it is the third of the fourteen under-44 boxes at 390 that
round 2 attributed to "Stash's `PerformerCard`, Ascension or the tag chips'
shared recipe". It is none of those. The other eleven really are Stash's card
markup (`stash-perf-country` 188.6 x 11.6, `stash-perf-scenes` 42.1 x 25.7) or
Ascension's (`timeline-opponent-link` 73.2 x 16), and the nine tag chips now
carry bands.

**Where it belongs.** The same button is on every performer card in the grid
and on the home rows, so the fix is the card recipe's rather than this page's,
which is why this is ranked third and why it may be a ledger row rather than a
lane's.

**Rule.** 10.3's 44px touch floor, 6.11.

**Fix.** Build, one selector, in the card recipe.

---

## 4. What passed

Do not re-verify these.

**Stability.** Five cold reloads of 257 at 1600: identical every time, 4,027
nodes under `#performer-page`, band 1546 x 1002.6, 14 tiles, 6 tabs, one
`.refract-pr-band`, one `#performer-page`, no `.detail-header`, zero errors,
11 captured log lines each time.

**Tabs.** Scenes to Galleries to Images to Groups to Appears With and back to
Scenes: URL correct at every step, `owned: true` at every step, Stash's
toolbar present at every step, zero errors, node counts 4,027 / 557 / 555 /
515 / 2,021 / 4,027. The Advanced Rating control survives every tab step,
which is what makes F1 a hand-over problem rather than a remount problem.

**Widths.** 1600 / 1440 / 968 / 807 / 600 / 390 on 257, 265, 513, 775 and
1358: no horizontal overflow at any step, zero uncaught errors at any step. A
sweep down and a sweep up land on the same numbers, and a fresh launch at 390
gives the same band height as a resize to 390 (775 809.8, 513 797.8, 1358
1206.9, 265 1545.6, 257 2192.4), so nothing is stuck on a stale layout.

**The keyboard, with real keys, on the user's own Stash.** On 257:
`r` `3` fires one `PerformerUpdate {id:"257", rating100:60}`; `r` `0` sends
`rating100:null`; `r` `5` sends `100`; `f` sends `favorite:false`; `e` hands
over to `.detail-header.edit` with 46 inputs and fires nothing; `c` keeps the
Scenes tab; `m` goes to `/performers/257/groups`; `,` is inert. Exactly one
mutation per press, every one refused by the guard.

**`g` is dead on both pages**, confirming round 2's environment note: pressed
on 257, which has a Galleries tab, the route does not change with the switch
on or off. `docs/briefs/rating-keybinds/BUILD_LOG.md` has taken the
correction.

**Focus.** A `2px solid` accent outline at `2px` offset, matched by
`:focus-visible` after a real Tab, on all nine of the page's control types:
Edit, Delete, the `.refract-pr-more` disclosure, the Stash ID pill, a tag
chip, a `.psrc-btn`, the title-row icon button, the card flip button and a tab
link. Three of them also carry the house accent shadow ring.

**Hover, with a real pointer.** The Stash ID pill (F2's sibling recipe, and
correct), and the details disclosure's underline in both modes.

**Contrast.** Fourteen elements on 257 in both modes, from rendered pixels;
worst dark 4.87, worst light 5.88, and the standing row measured separately
across all five entities in both modes with a floor of 4.87.

**Reduced motion**: animations under `#performer-page` drop from 69 to 1.
**Reduced transparency**: the band blur becomes `filter: none` with
`opacity: 0.35`. The 146 backdrop-filter expressions that remain under
reduced transparency are not this surface's: the theme's own page reports 150
in the same condition, and lite mode is the control that takes them to 6.

**Inventory against the theme's page on 257**, field by field: gender, age (as
`AGE AT DEATH`), death date, country, ethnicity, hair colour, eye colour,
height, weight, measurements, breast type, tattoos, piercings, Stash IDs,
details (3,710 characters against 3,717), tags (nine chips plus eight meters,
which is the seventeen), and Ascension's Match History and Past Matchups in
`.refract-pr-extension`. Career Length is the standing row's
`ACTIVE 2013 to 2017`. The theme's page appears to show two Stash IDs where
the owned page shows one; the database holds exactly one `stash_id` for 257
and Stash renders two elements for it, so nothing is missing. Height and
weight drop the imperial half on both, consistently, which `format.ts`
documents.

**Selection mode inside a tab panel.** A card checkbox click checks the box,
leaves the page owned and throws nothing.

**Empty state voice.** 775's line is sentence case, says what would fill the
slot and offers two actions by their own names, with no em dash (6.22 rule 3,
6.21).

---

## 5. Environment, not findings

- **Refract's injected popup chips are zero-sized focus stops.** On
  `/performers/257/scenes` the document holds 1,084 focusables and several
  hundred of them are `a.stash-tag-popup-chip` and `a.stash-performer-pill` at
  0 x 0, inside the scene cards below the band. They belong to
  `injectPerformerCircles` and the tag popups, not to this surface, and they
  are on every scene list in the theme. Worth a ledger row for whichever lane
  owns those popups.
- **The theme's own page puts the "9 tags" toggle inside the criterion meter
  grid** as a ninth track (`.refract-ph-tags-toggle`, 32.1 wide). It is the
  patched band, not the owned one, and it predates this round.
- **stash-tv's `ConfigurePlugin`** is the "swallowed: 1" on every run.
- **The six dev plugins the ledger listed are gone.** `.stash\plugins\` holds
  no `refract-*-dev` or `aa*-css-dev` directory, so the release cleanup the
  ledger asked for has happened and this review measured the shipped bundle.

---

## 6. For the ledger

- **"The reveal control's hover is a no-op in `pages/` and `pages-studio/`"
  should be re-worded and promoted.** In dark it is a no-op; in light it is a
  contrast failure, measured at 3.87:1 from rendered pixels against 11.22:1 at
  rest. See F2.
- **A new row: a hand-back on an owned page destroys whatever a plugin
  injected into the band, and the plugin has no signal to put it back.**
  Measured on the performer page with Advanced Rating (F1). Every owned page
  that unmounts and remounts a header has the same shape, so this wants one
  answer across the five surfaces rather than a per-lane patch, in the same
  place as the existing "The owned pages disagree about how a hand-over ends"
  row.
- **`.refract-card-flip-btn` is 27.8 x 41.2 with a 29 x 42 hit band** at every
  width. It is the theme's own control on every performer card, so it belongs
  to the card recipe rather than to this page (F3).

---

## 7. What I could not exercise, and why

- **Browser back and forward.** `history.back()` from inside the evaluate
  invalidates the execution context in this rig (`Inspected target navigated
  or closed`), because `probe.js` boots the origin and then sets
  `location.href`, which makes the entry under the tab pushStates a real
  document load. Round 2 exercised it with its own driver and found it
  correct; I could not re-read that number without writing a private copy of
  the harness, which the brief forbids.
- **The expired rating window** (`r`, a pause, then a digit). `PROBE_KEYS`
  presses 250 ms apart, which is inside the window; the harness has no way to
  hold a gap between two keys. Round 2 measured it with its own driver.
- **Rating systems other than stars.** This Stash is on stars, so the decimal
  path through `useRatingKeybinds` was not reached.
- **A real save, delete, merge or Stash-Box submission.** The guard refuses
  every mutation, so those were confirmed to open and to fire exactly one
  swallowed operation, not to complete.
- **Male-only read-outs.** The library holds no male performers by policy.
- **Seven of the eight accents.** The instance is on purple; light mode was
  measured genuinely on, in purple.
- **A Stash without the plugins.** Every measurement is against the user's
  live set, and F1 is by definition plugin-conditional: it needs Advanced
  Rating installed to be visible at all.
- **A real touch device.** The 44px bands in N6 and F3 are `elementFromPoint`
  geometry at 807, 600 and 390.
- **`prefers-reduced-motion` and `prefers-reduced-transparency` together.**
  Each was emulated on its own.
