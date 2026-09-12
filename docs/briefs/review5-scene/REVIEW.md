# Owned scene panel: review, round 5, the release gate

Reviewed 2026-09-12 against the deployed 1.25.0 candidate
(`C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256
`1dfcb951511c`, `DEPLOYED_FROM.txt` line `FULL TREE e95e56f entity-pages
(overseer, v1.25.0 candidate, inventory complete, defaults on)`), served
through the auth proxy on :9998. Stash v0.31.1. Lane `review5-scene`, probe
port 9241, `PROBE_LANE=review5-scene`, copies of `tools/measure/probe.js`,
`stamped.sh` and `tools/measure/entity/` with 9223 changed to 9241 and
nothing else.

This branch was cut from `entity-pages` at `e95e56f`, which is the deployed
commit. Every file this surface loads was compared with `\r` stripped from
both sides and is identical to the tree: `refract.js` `1dfcb951511c`,
`css/07_scene_details.css` `8f784bda30a5`, `css/12_mobile.css`
`b6e29423b18f`, `css/14_light.css` `65677f67bbd9`, `css/15_lite.css`
`507d70ea2c42`, `pages-scene/dist/refract-scene.js` `4f96c36d6641`,
`pages-scene/dist/refract-scene.css` `f609bab866da`. The `.js` fingerprint
has moved since `docs/briefs/scene-fixes-4/BUILD_LOG.md` closed at
`a85fec699bdc`; the difference is polish-final's default-on reader and its
ES2020 build-target change, and the bundle measured is the bundle in the
tree.

**No dev plugin is installed.** `C:\Users\ethork\.stash\plugins\` holds no
`*-dev` entry.

**The switch is unset on every primary run.** Every run carried, in order,
`pre-errs.js`, `pre-logs.js`, `pre-guard.js`, this lane's `pre-guard4.js`
(widening the shared guard by operation name to `metadataScan`,
`metadataGenerate`, `submitStashBoxSceneDraft`, `SceneMerge`, `SceneDestroy`,
`destroySavedFilter`, `setDefaultFilter`; the shared file now carries
`sceneMerge`, `scenesDestroy` and `SceneUpdate` itself) and `pre-clear.js`,
which removes every `own*Page` and `webgl*` key before the page's first
script. Where a comparison needed it, exactly one seed followed:
`pre-ownScenePage-off.js` for the theme's 1.24 panel,
`pre-ownScenePage-on.js` to prove an explicit `"1"`, plus `entity/pre-light.js`
or `entity/pre-lite.js` for the mode. Two further prescripts are this lane's
own: `pre-flip.js` (the round-4 `Storage.prototype` lock with the value on
`window.__flip`) and `pre-cls.js`, a `layout-shift` PerformanceObserver.

Every click below is a real `Input.dispatchMouseEvent` press and release at
an element's own centre, resolved in the page. Every key is a real
`Input.dispatchKeyEvent`.

Scenes used: 103836 (24 tags, 2 performers, a description), 32880 (138 tags,
3 performers), 17783 (1 tag, 1 performer, rated 100), 17189 (nothing), 63572
(4 markers), 2149 and 10050 (sparse on two of the three axes), 146005 (a
gallery), 186179 (7 performers), 193907 (12).

**Nothing was written.** After the whole matrix `{ configuration { ui } }` on
:9998 holds 52 keys under `refract`, none of them an `own*`, a `webgl*` or a
`hideSceneMeta`; `refract.lightMode` and `refract.liteMode` both read `"0"`
and `refract.accent` reads `"purple"`. 103836 reads `title "Anal Sharing",
rating100 null, o_counter 0, play_count 0, organized false` with its file
path intact; 17783 reads `rating100 100, o_counter 3, play_count 2`; 32880
reads `title "The J.O.B Scene 7", rating100 null`. Every mutation any run
fired was swallowed with its body recorded. Nothing in the repo was changed
except this file.

---

## 1. Verdict

**A stranger's first load of a scene page with no key set is at least as good
as the 1.24 panel in everything they can see and do, with one exception
they can do and one they can see, and the switch is safe to ship as the
default.** The inventory is complete on all seven tabs: with the disclosures
open the owned panel carries every link and every button the theme's panel
carries and two links more, 36 against 34, and on Markers, Filters, File
Info, History and Queue the two builds read identical link, button and
focusable counts. It is better on the measurements that decide whether a
page is usable rather than merely present: 47 of 47 controls clear the 44px
vertical touch floor at 968 and at 390 where the theme's panel clears 0 of
45, the type census is 7 size and weight pairs against the theme's 10, first
load settles with a cumulative layout shift of 0.0152 and 0.0137 against the
theme's 0.0266 and 0.0262, and in light mode the specification line reads
16.20 where round 3 measured the theme at 3.35.

**What would embarrass the author first is the operations menu at phone
width.** On the Markers tab and the History tab at 390, two taps on the kebab
leave the panel under an `rgba(0, 0, 0, 0.6)` scrim with seven menu items
painted on it while the toggle reports `aria-expanded="false"`, and the next
tap on the kebab does not clear it; the third tap is spent on the dismissal
rather than on what it was aimed at. The theme's own panel at the same width
and the same two tabs alternates open and closed cleanly, twice out of twice.
It is the narrow-width twin of the two states round 4 filed and
scene-fixes-4 closed, and it is reachable in two taps from a cold load.

**The one a user sees on every scene is smaller and is one line of code**:
the tag chips print their counts as raw digits where the theme's own panel
groups them, so the same chip reads `1307` on the default and `1,307` on the
panel it replaces, on 18 of the 21 chips 103836 shows at 1600.

---

## 2. Re-verification

### 2.1 The three round-4 findings

Round-4 review: `docs/briefs/review4-scene/REVIEW.md`. Fix lane:
`docs/briefs/scene-fixes-4/BUILD_LOG.md`. Measured by the review's own steps,
scenes and widths, with the key UNSET rather than seeded on.

| Round 4 | Status | My number |
|---|---|---|
| **N1** leaving the Edit tab discards the tab you clicked | **Closed** | Six real clicks on 103836 at 1600, the review's own sequence. Details 145, click Edit 430, **click Markers gives Markers 10** and still Markers 10 two seconds later, File Info 62, Edit 430, **click Filters gives Filters 99**. Where the review read Details 145 and File Info 62 on the two marked rows. The keyboard path is covered too: `e` then `k` lands on Markers, `e` then `i` on File Info, `e` then `a` on Details, and the owned panel returns in all three (`panels` 1) where the switch-off column stays Stash's. |
| **N2** cancelling Merge puts a scrim and a ghost menu back over the whole panel | **Closed** | Three real clicks, kebab then Merge then Cancel, then Markers, then two more kebabs. At 1600: at rest `ov 0 / items 0 / dd 0 / aria false / 473 nodes`; menu open `1 / 7 / 1 / true / 482`; during the hand-over `0 / 0 / 0 / false / 735` with a modal up; **after Cancel `0 / 0 / 0 / false / 471`**, the same at +1.5s; **the click on Markers switches the tab** (Markers, 406); the next kebab opens (`1 / 7 / 1 / true / 415`) and the one after closes (406). Byte for byte the fix lane's after table. `document.elementFromPoint` at the Details tab, the Markers tab, the kebab and the title all return the panel's own element. At 390 in a 1200-tall window: at rest 486, after Cancel **`0 / 0 / 0 / false / 484`**, and the Markers click switches the tab. Five consecutive Merge round trips read 473 then 471 five times with the heart present every time; the review's alternating 480 / 471 is gone. |
| **N3** Escape leaves the operations menu open to everything except the eye | **Closed** | One real click on `#operation-menu`, then one real Escape. Before the key the menu is open (`ov 1, items 7, dd 1, aria "true"`). After it: **`ov 0, items 0, dd 0, aria "false"`**, where the review read `dd 1` and `aria "true"`. The follow-up activation opens the menu again (`dd 1, aria "true"`) and the one after closes it, and the switch-off column reads the same four values in the same order. |

**Tally: 3 of 3 closed on the review's own numbers.** N2's fix carries no
residue at 1600; at 390 it uncovered a different state, which is N1 below and
is not a regression of N2 (the Merge round trip itself is clean at 390).

### 2.2 The build-log inventory, item by item

Everything the three named build logs claim, checked against the DOM.

| Claim | Log | Status | My number |
|---|---|---|---|
| The theme's menu overlay is swept off the stage on hand-over | scene-fixes-4 N2 | **True** | The overlay count is 0 during the hand-over and 0 after Cancel, at 1600 and at 390, and the four hit points return `A.nav-link.active`, `A.nav-link`, `BUTTON.btn.btn-secondary.minimal.dropdown-toggle` and `DIV.TruncatedText`. Generate, Generate thumbnail, Generate default thumbnail and Submit to Stash-Box all open and cancel leaving `ov 0, items 0` and the active tab's own element under the pointer. |
| The tab clicked on the way out of Edit is honoured | scene-fixes-4 N1 | **True** | The table above. The Filters pane reads 99 nodes against Stash's 101, which is the cold-render difference that log records and explains. |
| Escape closes the menu's state as well as its paint | scene-fixes-4 N3 | **True** | The table above. |
| Only the edit door adopts Stash's tab; the Merge door keeps the user's | scene-fixes-4 N1 | **True** | From Markers, kebab then Merge then Cancel returns to Markers, at 1600 and at 390. |
| `activeTabKey` moving up a component did not break the tab keybinds | scene-fixes-4 | **True** | Real keys at 1600: `a` Details / `scene-details-panel`, `k` Markers / `scene-markers-panel`, `i` File Info / `scene-file-info-panel`, `h` History / `scene-history-panel`, `e` hands over to Stash's edit form (`panels` 0). One panel and two uncaught on every one. |
| The standby stage keeps every plugin node across a hand-back | scene-fixes-3 R1 | **True** | Five Edit round trips at 1600: rating group 3 children, Advanced Rating's heart at `119.8, 206.3, 22, 22`, 9 visible strip controls, 1 panel / 1 marquee / 1 host, 21 chips, `.scene-tabs` 473 nodes cold and 471 from trip 1, document 1623 then 1624, `document.body` 13 children, 2 uncaught, on every one of trips 0 to 5. Five Merge round trips read the same. At 390 both doors: at rest rating group 3, heart `23, 389.9, 22, 22`, strip 9; during the hand-over 1, absent, 8; after, 3, present, 9 at 1.5s and at 4.5s. The heart's `22.5, 389.3, 23.1, 23.1` after the Edit trip at 390 is the pointer-resting artefact round 4 identified. |
| The fold survives a breakpoint crossing in both directions | scene-fixes-3, round-2 N1 | **True** | `PROBE_RESIZE`, both scenes, both directions, against my own cold readings. 103836 cold 1600 `panel 20, 89.8, 385, 890 / strip 28.5, 198.3, 358, 38 / tabs 28.5, 250.3, 358, 36.4 / 21 chips / "3 more tags" / credit 946.5 / overflow 0, 0`, after 390-to-1600 **identical**; cold 390 `0, 229.9, 390, 1167.2 / 24 chips / credit 1369.0`, after 1600-to-390 **identical**. 32880 cold 1600 `25 chips / "113 more tags" / credit 933.3`, after the crossing identical; cold 390 `0, 229.9, 390, 3407.3 / 138 chips / credit 3609.1 / 1057 nodes`, after the crossing identical. |
| An unset key means on | polish-final ruling 1 | **True** | A cold load of 103836 at 1600 with `pre-clear.js` and no seed mounts the owned panel: `body.refract-owned-scene` present, `panel 20, 89.8, 385, 890`, rating group 3, heart `119.8, 206.3, 22, 22`, 9 strip controls, 21 chips, credit 946.5, 473 nodes, 1 panel / 1 marquee / 1 host. |
| An explicit `"1"` behaves like unset | polish-final ruling 1 | **True** | The seeded run is identical to the unset run in all twenty fields read, to the tenth of a pixel and the node. |
| `"0"` still means off | polish-final ruling 1 | **True** | The seeded-off run has no `refract-owned-scene`, 0 panels, 0 marquees, 0 hosts, 0 owned chips, and 734 nodes under Stash's own `.scene-tabs`. |
| Nothing writes on a first load | polish-final ruling 1 | **True** | After a cold unset load, `localStorage` holds **zero** `refract.own*` or `refract.webgl*` keys, the swallowed-operation list holds exactly one entry and it is `stash-tv`'s `ConfigurePlugin`, and no `configureUISetting` body naming a `refract` key was sent. The single `console.error` is Apollo complaining that the guard swallowed that write, which is the guard's own artefact. |

### 2.3 The round-3 findings, re-spot-checked

Round 4 closed all six; all six are still closed.

| Round 3 | Status | My number |
|---|---|---|
| **R1** the hand-back destroys other plugins' controls | **Closed** | Section 2.2, five trips through both doors at both widths. |
| **R2** the light specification line is four and a half times quieter | **Closed** | Rendered pixels on 103836 at 1600, the clip being the element's own box, the ground its modal pixel, the ink the extreme luminance occurring at least twice. Light: `.refract-sp-date` ground 253 ink 31 **16.20**, `-fps` **16.20**, `-res` 253 / 34 **15.64**. Dark: 44 / 139 **4.10**, 44 / 139 **4.10**, 45 / 138 **3.99**. Computed colour `rgba(0, 0, 0, 0.88)` in light on all three. |
| **R3** the touch floor stops at 820 | **Closed** | Quarter-pixel `elementFromPoint` scan on both axes, every visible focusable in the panel, scrolled to the viewport centre first, threshold 43.5. **968 reads 47 of 47 vertical and 45 of 47 horizontal; 390 the same; 1199 the same.** 807 reads 46 / 45, 600 reads 46 / 44. 1200 reads 45 controls, 0 and 29, which is the desktop pointer layout at the edge the layout already had. The two horizontal misses are the deliberately overlapping avatars, 31.00 and 40.25 at 968 and 31.00 and 40.75 at 390; the vertical miss at 807 and 600 is the credit disclosure under the bottom dock, 27.25 at 807 and 0.00 on both axes at 600. **The theme's panel reads 0 of 45 vertical and 31 of 45 horizontal at 968, and 0 of 45 and 28 of 45 at 390.** |
| **R4** the tag disclosure announces "1 more tags" | **Closed** | Chrome's accessibility tree through `PROBE_AX_SEL`. With `body.refract-hide-scene-meta` driven on so the fold holds 23 of 24 chips: `{"role":"button","name":"1 more tag"}`. At rest on 103836 `"3 more tags"`, on 32880 `"113 more tags"`; the neighbours read `"More of the description"` and `"More of the performers"`. On 17783 the section headings announce `"TAG 1"` and `"PERFORMER 1"`; 63572 reads `Tags 3` and `Performer 1`. |
| **R5** the section count is under the 3:1 floor | **Closed** | Same pixel method. `.refract-sp-count` dark ground 39 ink 129 **3.83**, light ground 254 ink 147 **3.05**. The label beside it reads the same two numbers, so the count sits exactly on its label's alpha. Computed `opacity` 1, colour `rgba(255, 255, 255, 0.42)` in dark and `rgba(0, 0, 0, 0.42)` in light. |
| **R6** the confirmation focus fix, and why it is not wired here | **Closed** | The Delete dialog opened with three real clicks, then real keys with focus emulation on. `class="fade ModalComponent modal show"`, header "Delete Scene", footer `Cancel` (btn-secondary) then `Delete` (btn-danger), body carrying the file path and the two delete checkboxes. Five key cases, each a separate run: **none** open, focus the modal `div` at `tabindex="-1"`; **Tab** open, focus `INPUT.form-check-input`; **Tab then Enter** dialog **still open**, focus unchanged, route `/scenes/103836`, **no mutation** (the swallow count stays at 1, `stash-tv`'s `ConfigurePlugin`); **Enter** nothing; **Escape** nothing. **All five rows and the footer order are byte-identical with the switch off.** |

### 2.4 Round-1 and round-2 spot checks

- **Round 2 N2, the active tab's label.** Text range against box centre:
  **+0.59** on every one of the six tabs at 390 and at 968, +0.60 at 1600.
  Computed `display: block`, `padding: 13.6px 2px 11.6px`, `min-height: 44px`
  below 1200; `6px 2px 4px` and `min-height: 0` above. At 968 the plates keep
  their widths and gain the height: Details `100.3 x 44`, Edit `85.44 x 44`.
- **Round 2 N4, show cards.** Real click on the performers disclosure. 186179
  (7): row `38.5, 634.6, 328, 238.3`, card `158.8 x 238.3`, `scrollWidth 1174`
  against a client width of 328, **pane overflow 0**, credit bottom 936.0
  against a panel bottom of 979.8, tag fold 23 to 8 chips, `scroll-snap-type:
  x`, `scrollbar-width: thin`. 193907 (12): `scrollWidth 2021`, still one row,
  overflow 0. 32880 (3): 497 / 328. 103836 (2): **328 / 328, no invented
  scroll**. Closing returns every number.
- **Round 2 N7, the studio eyebrow.** Box `44.06 x 44.69`, `padding: 16.35px
  3.1px 13.65px` with the matching negative margins, text range 37.88 x 13,
  delta **+0.50** at 390 and 968; at 1600 the box is `37.88 x 14.7` with no
  padding and the delta is **-0.85**. The house values.
- **Round 1 F6, the disclosures have a hover state.** Real pointer at (57,
  775), 1600 dark: hovered `rgb(233, 213, 255)` on `rgba(168, 85, 247, 0.12)`
  with `rgba(168, 85, 247, 0.28) 0 0 0 1px inset`; the two unhovered
  disclosures rest at `rgb(192, 132, 252)`, transparent, none.
- **Round 1 F8, the marker See All keeps the title.**
  `h3.scene-header.refract-sp-hook` at `38.5, 118, 1, 1`,
  `aria-hidden="true"`, `position: absolute`, `clip-path: inset(50%)`. On
  63572 and 146005 the See All href carries character-for-character the same
  label string the theme's panel produces on the same scene.
- **Round 1 F9 and F10, the operations menu.** One real click opens it; the
  seven items read `Rescan`, `Generate…` (U+2026), `Generate thumbnail from
  current`, `Generate default thumbnail`, `Submit to Stash-Box`, `Merge...`,
  `Delete`, and the list is **string-identical to the native
  `.dropdown-item` list in the same document and to the theme's** on the same
  server.
- **The rating keybinds, with real keys.** `PROBE_KEYS="r,3"` on 103836 fires
  `SceneUpdate {"input":{"id":"103836","rating100":60}}`, swallowed. The same
  keys with the switch off fire the byte-identical body. The tier chip reads
  `Unrated` / `rated="0"` / title "Not rated. Click to rate." and
  `.rating-stars.rating-stars-precision-tenth` in both runs. `o` fires
  `SceneAddO` in both.

---

## 3. New findings, ranked by how often a user would hit them

### N1. At phone width, two taps on the kebab lock the panel under a scrim

**Steps.** 103836 at 390 x 844, dark, no key set. Real clicks: the Markers
tab, then `#operation-menu`, then `#operation-menu` again. Repeat on the
History tab.

**What happened.** The second tap does not close the menu. The overlay stays
painted with all seven items on it and the toggle reports closed, and a third
tap on the kebab reads the same, so the state does not recover by repeating
the gesture.

| at 390, after the second kebab tap | Details | **Markers** | Filters | File Info | **History** |
|---|---|---|---|---|---|
| `.st-op-menu-overlay` | 0 | **1** | 0 | 0 | **1** |
| painted `.st-op-menu-item` | 0 | **7** | 0 | 0 | **7** |
| `.dropdown-menu.show` | 0 | 0 | 0 | 0 | 0 |
| `aria-expanded` | false | false | false | false | false |
| `.st-op-menu-card` box | absent | **35, 305, 320, 286** | absent | absent | **35, 306, 320, 286** |

The same two taps on the **theme's panel**, same width, same two tabs: `ov 0,
items 0, dd 0, aria false`, card absent, twice out of twice. From a cold load
on the Details tab both builds alternate cleanly over four taps, `ov` 1, 0,
1, 0.

**The geometry, so the fix lane does not re-derive it.** The owned strip puts
the kebab's centre at **355, 401** at 390; the theme's puts it at 367, 353.
On Markers and History the pane is short (10 and 30 nodes), so the panel is
short, so the theme's centred menu card is drawn at `35, 305, 320, 286`,
whose right edge is **x 355**, exactly the kebab's centre. On Details the
same card is drawn at `35, 648, 320, 286`, clear of the kebab by 247px, and
the tap lands unambiguously on the scrim and dismisses it.
`document.elementFromPoint` at 355, 401 returns `DIV.st-op-menu-overlay` in
the stuck state, so the point reads as scrim and the press does not dismiss:
the click is landing on the card's edge, `refract.js`'s overlay teardown does
not run, and React-Bootstrap's root-close sees a click outside the native
menu and sets the component closed. Painted menu, closed component.

**What the user is left with.** The whole panel is behind an
`rgba(0, 0, 0, 0.6)` scrim: `document.elementFromPoint` at the tab strip
returns `BUTTON.st-op-menu-item`, at the kebab `DIV.st-op-menu-overlay`. A
tap on the scrim below the card does nothing (the overlay does not reach that
far at this height). A tap on a tab dismisses the overlay and **does not
switch the tab**, which is exactly the symptom round 4 filed as N2 and
scene-fixes-4 closed at 1600.

**What should happen.** The second tap on the kebab closes the menu, as it
does on Details, as it does on the theme's panel on every tab.

**Frequency.** Every phone user who opens the operations menu twice from the
Markers or History tab. Two of the five tabs at the one width a phone gives
you.

**Rule.** P4, 6.14, 10.3 "every click still lands on Stash's element".
**Fix: build.** Either the owned strip insets the kebab so it cannot coincide
with the centred card's edge, or `refract.js`'s overlay dismisses on any
press that is not on an item. The second is `refract.js`'s file and the first
is this bundle's, so the choice is the overseer's; the ledger row about
transient chrome travelling with the stage is where it belongs.

### N2. The tag chips lose the digit grouping the theme's own panel applies

**Steps.** 103836 at 1600, dark, no key set. Read the tag chips.

**What happened.** `Threesome (BGG) 1307`, `69 1343`, `Ass to Mouth 1603`,
`No Condom 1871`, `Hairy Pussy 1936`, `Threesome 2004`, and so on. The theme's
panel on the same scene reads `1,307`, `1,343`, `1,603`, `1,871`, `1,936`,
`2,004`.

| 103836 at 1600 | owned default | theme's panel |
|---|---|---|
| leaf strings of four or more bare digits | **18** | **0** |
| leaf strings grouped with commas | **0** | **20** |

(The two extra on the theme's side are the three chips the owned fold puts
behind its disclosure, minus one below 1000.)

**The mechanism.** `pages-scene/src/scene/TagRow.tsx:383` writes
`<span className="refract-sp-tag-n">{counts[tag.id]}</span>`. `refract.js`
has a helper for exactly this job and uses it on the same element of the
panel this one replaces: `stGroupDigits` at `refract.js:16971`, called at
`refract.js:17196` as `badge.textContent = stGroupDigits(count)`. Stash's own
`Counter` (`ui/v2.5/src/components/Shared/Counter.tsx`) goes further and uses
`intl.formatNumber`, which is locale-aware, so on a German or French Stash
Stash writes `1.307` or `1 307` and this writes `1307`.

**What should happen.** The count is grouped. `plugin-api.ts` already
publishes `formattedMessage()`, and `Intl.NumberFormat(undefined)` is what
`formatDateTime` in the same bundle already does for dates, correctly.

**Frequency.** Every scene with a tag whose scene count reaches four digits,
which on this instance is most of them: 18 of the 21 chips 103836 shows at
1600.

**Rule.** 6.21 (the words are part of the theme and follow the same
discipline), and the ledger's standing row about hardcoded strings where
Stash localises. **Fix: build**, one call.

### N3. The record row's labels are hardcoded English, and one of them drops a word

**Steps.** 103836 at 1600. Read the record row under the tag block.

**What happened.** `Added Feb 11, 2026, 04:09 PM   Updated Jun 23, 2026,
10:30 PM   Code 100751   Director Laurent Sky`. Stash's own panel writes
`Created At`, `Updated At`, `Studio Code` and `Director`, each through a
message id.

`pages-scene/src/scene/DetailsPanel.tsx` lines 312, 315, 318 and 324 write
the literals `"Added"`, `"Updated"`, `"Code"` and `"Director"`. Stash's
`en-GB.json:1442` has `"scene_code": "Studio Code"`.

**What should happen.** Two separate things. The localisation half is the
ledger's existing row about the four `ActionBar.tsx` files, and it now
reaches a fifth file; `plugin-api.ts` publishes `formattedMessage()` and
these are four call sites. The wording half is this panel's own: `Code` on a
panel whose eyebrow is the studio name reads as "the scene's code" when the
field is the studio's, and the shorter label is not worth the ambiguity.
`Added` and `Updated` are better sentences than `Created At` and `Updated At`
by 6.21 and should stay.

**Frequency.** Every scene, but invisible on an English Stash except for the
`Code` ambiguity.

**Rule.** 6.21, P6. **Fix: build**, in the shared pass the ledger already
holds for the four `ActionBar.tsx` files.

### N4. The bottom dock covers the tab strip at two widths where it does not cover the theme's

**Steps.** 103836 at 740 x 900 and at 767 x 900, dark, no key set, first load,
no scrolling. Aim at any tab.

**What happened.** Every one of the six tab centres hit-tests to the theme's
bottom dock, not to the tab. A real click aimed at Markers at 767 x 900
navigates to `/scenes` with the dock's saved filter and unmounts the panel.

| width x 900, first load | owned tab-strip centre y | tab centres hitting the dock | theme's tab-strip centre y | theme's tab centres hitting the dock |
|---|---|---|---|---|
| 700 | 814 | 0 of 6 | 758 | 0 of 6 |
| **740** | **836** | **6 of 6** | 781 | 0 of 6 |
| **767** | **851** | **6 of 6** | 796 | 0 of 6 |
| 790 | 901 (below the fold) | 0 visible | **846** | **6 of 6** |
| 807 | 911 (below the fold) | 0 visible | **855** | **6 of 6** |
| 850 | 887 | 0 of 6 | 880 | 0 of 6 |
| 900, 950, 968 | below the fold | 0 visible | below the fold | 0 visible |

The dock is `.refract-mobile-dock`, `position: fixed`, `z-index: 110`,
occupying the band **819 to 877** at every width in the table.

**This is the theme's, not the owned panel's, and the owned panel relocates
it.** Both builds lose the tab strip at two of the nine sampled widths, just
at different ones, and the cause is the same for both: on the scene route the
dock's content reservation is not applied. `css/12_mobile.css:551-554` sets
`.main.container-fluid { padding-bottom: calc(var(--refract-dock-footprint) +
var(--gap-md)) !important; }` inside `@media (max-width: 900px)`, and
`--refract-dock-footprint` resolves to `calc(max(23px, 0px) + 58px)` with
`--gap-md` at `0.5rem`, so the reservation should be 88px. Measured at 767 x
900: `DIV.main.container-fluid` computes **88px on `/scenes` and on
`/performers` and 0px on `/scenes/103836`**, on both builds. Something on the
scene route outranks it.

**What should happen.** The dock reserves its own footprint on the scene
route as it does on the list routes, and no surface has to know where the
dock is.

**Frequency.** A tablet-width window at these two widths, on first load,
before any scroll. One scroll of 60px cures it, and the page does scroll
(`scrollHeight - clientHeight` is 615 at 740 and 630 at 767), so nothing is
permanently unreachable.

**Rule.** 6.11 ("safe-area inset folded INSIDE the bar"), P6. **Fix: build,
and it is `css/12_mobile.css`'s, not this bundle's.** The row belongs in the
ledger beside the existing "the bottom dock has no bottom inset at 600 and
807" note, which is the same fact read from the `body` rather than from
`.main`.

---

## 4. Pre-existing, measured identical on the theme's panel

Recorded so the fix lane does not chase them into this bundle.

- **The strip's tab order does not follow its visual order.** DOM order of the
  strip's nine visible controls reads x `39, 120, 215, 247, 289, 324, 148,
  355, 176`; sorted, `39, 120, 148, 176, 215, 247, 289, 324, 355`. No control
  carries a `tabindex`, so DOM order is Tab order. **Byte-identical with the
  flag off**, same nine x values in the same DOM order. It is `refract.js`'s
  own injections arriving late in the DOM.
- **`prefers-reduced-transparency` leaves the panel's `backdrop-filter` in
  place.** The fill goes from `rgba(255, 255, 255, 0.1)` to
  `rgba(36, 36, 40, 0.97)` and `backdrop-filter` stays `blur(10px)` in both
  builds. At 0.97 alpha nothing shows through, so it is a layer that costs
  and does not read. Lite mode does it properly (`backdrop-filter: none`).
- **The operations kebab is `--accent` at 0.7 in light, not `--accent-ink`.**
  Computed `rgba(147, 51, 234, 0.7)`; from rendered pixels ground 239 ink
  (172, 106, 234), **3.04:1**, which clears the non-text floor by 0.04. The
  two glyphs beside it read 3.27 and 3.55. **Byte-identical with the flag
  off**, so it is `07_scene_details.css`'s call and 3.1's `--accent-ink` rule
  is the one it wants.
- **The tab links take a 9px radius, not `--radius-sm`'s 12px.** Identical on
  both builds; `css/07_scene_details.css:3225` sets it and the comment above it names
  the geometry (concentric with the container's 12px across 3px of padding)
  and says in as many words not to change it to 12. Settled, not drift.
- **The panel collapse control is mouse-only and has no name.**
  `.scene-divider` is a `DIV` with no `tabindex`, `role` or `aria-label`,
  `407.5, 69.8, 15, 930` at 1600. A real click collapses correctly (panel
  `20, 90, 385, 890` to `0, 0, 0, 0`, player `425, 90, 1155, 890` to
  `28, 90, 1552, 890`) and a second restores every number. It is
  `refract.js`'s control and present with the flag off.

---

## 5. What passed

Verified this round, so the fix lane need not re-check.

- **The inventory is complete.** On 103836 at 1600 with every disclosure
  opened, the owned panel carries **36** visible links against the theme's
  **34**, 12 buttons against 11, 48 focusables against 45, and the set
  difference of hrefs is **empty in both directions**. At rest the only
  difference is the three tag links behind the fold disclosure. On Markers,
  Filters, File Info, History and Queue the two builds read identical link,
  button and focusable counts (8/10/18, 7/26/33, 14/10/24, 7/13/20,
  11/12/23). The tab set is character-identical including
  `data-rb-event-key` on 103836, on 63572, on 146005 (Gallery in third
  position) and with a queue (Queue in second position).
- **Every strip control does what it does on the theme's panel.** Real clicks,
  compared operation by operation: the tier chip opens the rating popover with
  no mutation, Organized fires `SceneUpdate`, the counters fire `SceneAddPlay`
  and their peers, Advanced Rating's heart fires its own `SceneUpdate`, the
  multiview button fires its four plugin mutations. Every row is identical
  with the switch on and off, including the error count.
- **The Queue tab.** Round 4 could not build a queue; `?qs=103836&qs=17783&qs=32880`
  is the format (`sceneQueue.ts:80`). The tab appears in second position with
  key `scene-queue-panel` on both builds, and its pane reads 11 links, 12
  buttons, 23 focusables and the same text on both.
- **Determinism.** Five consecutive cold loads of 103836 at 1600: panel
  `20, 89.8, 385, 890`, strip `28.5, 198.3, 358, 38`, tab strip
  `28.5, 250.3, 358, 36.4`, 21 chips, credit bottom 946.5, zero pane and
  document overflow, 473 nodes, 2 uncaught, every time.
- **Widths.** 390, 600, 807, 968, 1440, 1600 dark, cold: `0, 229.9, 390,
  1167.2` / strip 86 / tabs 51.6 / 24 chips / credit 1369.0; `0, 527.8, 600,
  930.1` / 86 / 51.6 / 1429.8; `20, 676.7, 767, 919.6` / 86 / 51.6 / 1549.8;
  `20, 767.3, 928, 827.6` / 38 / 51.6 / 1548.3; `20, 89.8, 385, 890` / 38 /
  36.4 / 946.5 at 1440 and 1600. Zero document and pane overflow and 2
  uncaught at all six. **Light at 390, 968 and 1600 is identical to dark to
  the tenth**, chip count and disclosure text included.
- **First-load stability.** Cumulative layout shift over two cold loads each:
  owned **0.0152** and **0.0137**, theme **0.0266** and **0.0262**. First
  contentful paint 424 / 360 against 408 / 348.
- **The type ladder.** Leaf text elements inside the panel, by size and
  weight: the owned panel has **7 pairs** at 1600 and **7 at 390** (11.20/600
  x30, 10.08/600 x25, 10.08/700 x6, 10.08/500 x4, 11.20/500 x3, 12.88/400 x3,
  21.00/700 x2), four rungs of the scale and nothing invented. The theme's
  panel has **10**. 3.5 rule 2 asks for six or seven.
- **The eyebrow.** `rgba(255, 255, 255, 0.55)`, 10.08px, weight 700,
  uppercase, letter-spacing 0.8064px, which is `--fs-xs` at `--track-eyebrow`.
  Achromatic, so P1's canonical failure is not present: the two most saturated
  inks in the panel are the active tab link and the disclosure, both at 0.476,
  and the studio eyebrow is at 0.
- **Contrast, from rendered pixels** on 103836 at 1600. Dark: title 11.81, tag
  chip 9.39, disclosure 5.65, eyebrow 5.19, specification 4.10 / 4.10 / 3.99,
  section label and count 3.83, tier chip 3.43. Light: title 16.20,
  specification 16.20 / 16.20 / 15.64, tag chip 12.09, disclosure 11.36,
  eyebrow 6.96, tier chip 4.70, section label and count 3.05. Everything
  clears its floor.
- **Focus.** 45 of 45 controls inside `.scene-tabs` take focus at 1600 under
  focus emulation with a real Tab press, and every one shows the house ring,
  `outline: rgb(192, 132, 252) solid 2px` at `outline-offset: 2px`. 44 carry
  no shadow and one carries the accent glow. **Identical count and rings with
  the flag off.**
- **The five P5 conditions.** Dark `rgba(255, 255, 255, 0.1)` with
  `blur(10px)`. Light identical geometry, inks flipped to `rgba(0, 0, 0, ...)`.
  Lite `rgba(20, 20, 24, 0.96)` with `backdrop-filter: none`, geometry
  unchanged to the pixel, 21 chips, zero overflow. Reduced motion takes the
  face's `transform 0.18s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.15s`
  and the disclosure's `background 0.15s, box-shadow 0.15s, color 0.15s` both
  to `none`. Reduced transparency takes the fill to
  `rgba(36, 36, 40, 0.97)`.
- **The sparse cases**, cold at 1600 dark, zero pane and document overflow and
  2 uncaught on all six: 17189 (nothing) draws the invitation "This scene has
  no description, tags or performers yet." with an Edit action, record at
  358.1; 2149 (a performer only) record 276.1; 10050 (a description only)
  record 368.9; 17783 (1 tag, 1 performer) 1 chip, 1 face, record 369.1 and
  the singular labels `Tag 1` / `Performer 1`; 63572 3 chips and `Tags 3` /
  `Performer 1`; 146005 1 face.
- **Tab cycling with every grid on.** Three full cycles of all six tabs, 18
  real clicks, each including an Edit hand-over and back: 1 panel, 1 marquee,
  1 host, rating group 3, heart present, 9 strip controls, `document.body` 13
  children and 2 uncaught after every one of the 18. Document nodes settle at
  1624 / 1559 / 2295 and do not grow.
- **Five navigation round trips with every switch on** (the unset default), out
  through a performer page, the scene grid, the tag grid, the performer grid
  and the home page and back by `history.back()`: rating group 3, heart at
  `119.8, 206.3, 22, 22`, 9 strip controls, 21 chips and **471 nodes** under
  `.scene-tabs` on every return, `document.body` 13 children throughout. The
  document grows from 1623 to 1660 over the five and then stops. Errors arrive
  at 4 per round trip in exactly the three documented classes:
  `stashUserscriptLibrary7dJx1qPFork`'s `findScene.performers is not iterable`
  (12), Stash's own `ScenePlayer` chunk's null `querySelector` (5), and a
  detail-free `Script error. @:0` (5).
- **The switch flips mid-session.** Four flips across eight navigations with
  no reload: **473** nodes owned, **734** Stash's, **471** owned, **734**,
  **471**. One panel, marquee and host every time it returns, the heart
  present in both states, no new error class.
- **Voice.** No em dash and no emoji in any visible string the panel owns. The
  one pictographic glyph is Advanced Rating's star; the theme's panel carries
  29 such glyphs to the owned panel's 1. Every label is sentence case except
  the eyebrows, which are the 6.13 treatment.
- **The performer faces are named.** The face link carries
  `title="Abella Danger"` and Chrome's accessibility tree computes
  `{"role":"link","name":"Abella Danger"}`; the inner image is correctly
  `alt=""` as a decorative image inside a named link. The theme's relies on
  the image's `alt` instead. The studio logo image is absent from the owned
  panel's DOM and present but CSS-hidden at `0 x 0` on the theme's, which the
  theme's own `08_misc_mid.css` decision already hides, so nothing visible is
  lost and the `/studios/1` link is on both.
- **The delete question is Stash's own**, header, body, file path, both
  checkboxes and footer order identical in both builds.
- **The panel's contract** holds live: `.scene-tabs` root with `.refract-sp`,
  `.refract-sp-marquee`, `.scene-toolbar` with `.scene-toolbar-group`, two
  `.count-button` groups, `.organized-button`, `#operation-menu` inside
  `div.dropdown`, `.rating-stars`, six `.nav-link`, `.scene-divider`,
  `.st-tier-chip`, `h3.scene-header.refract-sp-hook` and
  `body.refract-owned-scene`. The row's children read `DIV.scene-tabs
  refract-sp order-xl-first order-last`, `DIV.refract-sp-host`,
  `DIV.scene-divider d-none d-xl-block`, `DIV.scene-player-container`, with
  `grid-template-columns: 385px 1155px`.

---

## 6. What I could not exercise, and why

- **The Groups tab.** No scene on this instance has a group:
  `findScenes(scene_filter: {groups: {modifier: NOT_NULL}})` returns
  `count 0`. Unchanged from rounds 1 to 4, and now confirmed from the
  server rather than inferred.
- **Confirming a Merge or a Delete.** The dialogs were opened and cancelled;
  Next and Delete were never pressed, to keep this session off a destructive
  path even with the widened guard up.
- **Mutations landing.** Every rating, save, scan, generate, merge, delete and
  counter write was swallowed, so optimistic and post-mutation rendering is
  unobserved. Each was confirmed to fire by the swallow count and the recorded
  body.
- **A failed tag-count query.** `useTagCounts` documents a fallback to Stash's
  own tag order when the query returns nothing, and the rig has no way to fail
  one query while letting the scene query through.
- **Accents other than purple.** The instance is configured to purple and the
  accent is a server-side preference, so the eight-accent sweep in 10.3 was
  not run.
- **A real touch device.** Every hit-band number is `elementFromPoint` on a
  quarter-pixel grid, which is the honest proxy and not a thumb.
- **A real click after a real key in one run.** `probe.js` fires `PROBE_KEYS`
  after `PROBE_ACTIONS`, so the N3 follow-up activation is `element.click()`
  on the toggle, labelled as such, and the switch-off column was taken the
  same way so the two are compared like with like.

---

## 7. Ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that touch this surface,
re-checked.

- **"Scene panel: nothing open that belongs to this surface alone after
  scene-fixes-4."** **Not quite true.** N1 above belongs to this surface at
  390 and does not exist on the theme's panel; N2 and N3 belong to it on every
  scene. The two items the row lists as accepted rather than filed are both
  still exactly as described: the bottom dock has no bottom inset at 600 and
  807 (`body` `padding-bottom` 0px there, 48.75px only at 390), and the two
  horizontal touch misses at 968 and 390 are the deliberately overlapping
  avatars at 31.00 and 40.25 / 40.75. The dock row wants the correction in
  N4: the reservation the theme writes for the dock is on
  `.main.container-fluid`, not on `body`, it computes 88px on `/scenes` and
  `/performers` and 0px on `/scenes/103836`, and that is what puts the tab
  strip under the dock at 740 and 767 by 900.
- **"A hand-over stage must be SWEPT of the theme's transient chrome before it
  leaves the document, and only the scene panel has been."** **True and the
  sweep works**, at 1600 and 390, on every menu item, verified from the
  outside. N1 is the same row read from a different angle and belongs beside
  it: sweeping the stage on the way out does not settle what happens when the
  theme's overlay is open and the user presses a point the theme's own
  teardown does not claim. When `useStandbyStage` becomes one module, "what
  the stage must shed" is one parameter and "which presses the theme's
  transient chrome answers" is a second question that is `refract.js`'s.
- **"The owned pages disagree about how a hand-over ends" and "a hand-back has
  to give a plugin its nodes back".** Both still true, and the second is
  verified again from the outside: five Edit round trips and five Merge round
  trips at 1600, both doors at 390, every plugin node home every time.
- **"The confirmation focus fix" / the shared confirmation module.** Still open
  and still correctly not wired here; section 2.3 R6 is the measurement. The
  rule the scene-fixes-3 log proposes holds against what I measured: this
  panel's dialogs put Cancel second-to-last, so focusing it would put Delete
  one Tab from Enter.
- **"The action row's labels and the delete question are hardcoded English on
  all four owned pages."** The row names four `ActionBar.tsx` files. **It is
  five files, not four**: `pages-scene/src/scene/DetailsPanel.tsx` writes
  `"Added"`, `"Updated"`, `"Code"` and `"Director"` at lines 312, 315, 318 and
  324, which is N3. The scene panel's date value is NOT part of it:
  `formatDateTime` in the same file uses `Intl.DateTimeFormat(undefined, ...)`
  and is correctly locale-aware, which is the pattern the labels want.
- **The dev-plugin row.** **Still closed.** No `*-dev` entry in
  `C:\Users\ethork\.stash\plugins\`.
- **Environment notes.** All confirmed on every run:
  `stashUserscriptLibrary7dJx1qPFork` throws `findScene.performers is not
  iterable` twice on every scene route with the switch on and off; the guard's
  "swallowed: 1" is `stash-tv`'s `ConfigurePlugin`, and the single
  `console.error` per load is Apollo complaining about that swallow; Stash's
  own `ScenePlayer` chunk adds one null `querySelector` per scene-and-back
  round trip; `Script error. @:0` arrives at one per navigation round and
  carries no file, line or message.

Worth adding to the ledger rather than to a fix:

- **The dock's content reservation does not reach the scene route.**
  `css/12_mobile.css:551-554` reserves `calc(var(--refract-dock-footprint) +
  var(--gap-md))` on `.main.container-fluid` inside `@media (max-width:
  900px)`, with `!important`, and the token resolves to 81px plus 7px. At 767
  x 900 the element computes 88px on `/scenes` and `/performers` and **0px on
  `/scenes/103836`**, on both builds. Something on the scene route outranks
  the `!important`. It is the cause of N4 and of the round-4 "no bottom inset
  at 600 and 807" note, and it is one fix for both.
- **`refract.js` already has the number formatter this bundle needs.**
  `stGroupDigits` at `refract.js:16971` is called on the theme panel's own tag
  badge at `refract.js:17196`. N2 is the owned panel not having the
  equivalent. Whichever lane takes it should take
  `Intl.NumberFormat(undefined)` rather than the comma literal, because
  Stash's `Counter` is locale-aware and `refract.js`'s helper is not, and the
  owned pages are the place to fix that rather than to copy it.
- **The `refract-fs` console line.** Every scene load logs
  `[refract-fs] registered on FrontPage` and
  `[refract-fs] registered on FilteredRecommendationRow` alongside the
  `[refract-front]` pair, so two names register on the same two components on
  every route. `refract-fs` appears nowhere in the deployed `refract.js` and
  the deployed front bundle is `pages-front/dist/refract-front.js`. Not this
  surface's, but nobody has named it and a duplicate registration on the home
  page's two patch points is worth someone's ten minutes.
