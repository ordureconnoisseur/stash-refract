# review5-settings

Round 5, the release gate, on the Refract section of Settings > Interface on
the deployed v1.25.0 candidate. The lanes that built this round are
`polish-4` (`docs/briefs/polish-4/BUILD_LOG.md`, rounds on review4's N1 to N7)
and `polish-final` (`docs/briefs/polish-final/BUILD_LOG.md`, rulings 1 to 4:
defaults on, the drawer rename and copy, the reduced-motion card back, es2022).
The round-4 review is `docs/briefs/review4-settings/REVIEW.md`.

Build measured throughout: deploy dir `C:\Users\ethork\.stash\plugins\refract\`,
`refract.js` sha256 prefix `1dfcb951511c`, md5 `98301733d6509d4fbd3d06f422d07116`,
whole-deploy harness fingerprint `17f0074e7687` on every run in this report,
`DEPLOYED_FROM.txt` last line `FULL TREE e95e56f entity-pages (overseer,
v1.25.0 candidate, inventory complete, defaults on) 2026-09-12 10:33, parity
50/50`. Branch `entity-pages` at `e95e56f`.

Rig: own copies of `probe.js` and `stamped.sh` on port 9248,
`PROBE_LANE=review5-settings`. Every run carried `pre-errs.js` (which now also
records `console.error` into `window.__consoleErrors`), `pre-logs.js`,
`pre-guard.js` and `pre-clear.js`. Because the switches now default ON, the
primary runs carry NO seed: `pre-clear.js` alone, which is the stranger's first
load. `pre-own-off.js` is used for the theme comparison and `pre-own-on.js`
only to prove an explicit `"1"` behaves like an absent key. Two prescripts of
my own, both read-only and neither writing a settings key:

- `pre-r5-open.js`, a copy of round 4's opener: sets `details.open = true` on
  the three drawers as soon as the panel renders, because `PROBE_AX_SEL` runs
  before the expression and a control inside a closed `<details>` is not in the
  accessibility tree. It does cause `refract.previewsOpen` to be written to
  localStorage by the drawer's own `onToggle`, which is the same write a user's
  click makes; runs that read the cold drawer state do not carry it.
- `pre-r5-focus.js`, which records every `focusin` and seeds focus on a named
  control so a run of real Tab presses walks from a known start.

The shared guard now slices a swallowed body at 4,000 characters rather than
160, so the full `configureUISetting` body (1,805 characters at its longest
here) is readable from `window.__swallowedOps` directly. The private body
capturer three lanes wrote is no longer needed.

Server state, read through the proxy before the first run and after the last:
`configuration.ui.refract` holds **52** keys, none of them an `own*`, a
`webgl*`, a `*Open` or `refract.pcHideRating`; `refract.accent` is still
`purple`, `refract.lightMode` and `refract.liteMode` still `"0"`. Nothing this
lane did reached the server.

---

## 1. Verdict

Ship it: the mechanics are clean and I could not make them misbehave, with
nine switches rendering checked from an absent key on every one of five cold
loads, zero `configureUISetting` naming `refract` on any cold load at any of
ten width-and-mode cells, seven live rows each writing their own key at `"0"`
then `"1"` with exactly one swallowed sync per flip and the explicit value in
the body, two inert rows that write nothing under a real pointer press, and
zero uncaught errors across every run in this report. What would embarrass the
author first is the Home page rows switch: it is on by default, it does nothing
at all in light mode, the console says so out loud
(`[refract-front] falling back to the theme front page: light mode`, 0 canvases
and 270 DOM cards against 3 canvases in dark), and it is the only row in its
band whose help does not name that fallback while the two rows directly beneath
it both do. Second is the vocabulary: the intro and two rows tell a reader that
turning a switch off brings back "its 1.24 page or list", which is a version
number rather than a thing, and the reader this section is written for is
someone meeting Refract at 1.25.0 who never ran 1.24.

Nothing here loses data, nothing writes on boot, an explicit `"1"` and an
absent key behave identically on the surface and on the route, an explicit
`"0"` still stands every surface down, and a switch flipped off in one session
brings the old surface back on the next navigation without a reload.

---

## 2. Re-verification

### 2a. Round-4 findings

Every round-4 finding re-run on the deployed build by that review's own steps
and numbers. My figure is beside the lane's where there is one.

| # | Round-4 finding | Verdict | Evidence |
|---|---|---|---|
| N1 | The light/dark toggle has a visible state and no ARIA state | **Closed** | Read off Chrome's tree, not the DOM. Dark: `pressed: "false"`, `.is-active` absent, `title` "Switch to light mode". Light: `pressed: "true"`, `.is-active` present, `title` "Switch to dark mode". In both, `description` is the accent row's help verbatim ("Click a swatch to apply instantly. Saved with your Stash settings, so every browser you open Stash in gets the same accent.") and `aria-describedby` is `plugin-refract-accent-help`, the same target its eight neighbours carry. Band 45 x 45; the eight swatches 44 x 45, seven `pressed: false` and `true` on Purple, the current accent |
| N2 | Lite mode does not turn off four frosted backgrounds inside its own panel | **Closed** | `refract.liteMode` pinned on `Storage.prototype` so the class is genuinely held at boot. Elements inside `#refract-settings-section` whose computed `backdrop-filter` is not `none`: baseline dark **13** (round 4's 13, the same list), lite **0** (was 4). The four were `.stash-perf-rating`, `.stash-perf-age`, `.stash-perf-ocount` and `.stash-perf-scenes` at `blur(6px)`; none of them survives. `getAnimations()` 0, 20 rows, 0 rows overflowing, 0 errors in the lite cell. See N6 below for the arm the fix did not cover |
| N3 | The Scene list row's shared reassurance named no gap | **Closed, by a different route than the fix the review asked for** | polish-4 added the gap clause the review asked for; `polish-final` then struck every gap clause from all three list rows, on the ground that the host lanes closed them. The three rows now read alike: "Same cards, same toolbar, same filters", with a fallback clause on two of them and none on the third. I checked the claim rather than the string: on `/performers` the canvas grid draws 20 flip controls and 34 Ascension nodes and its hit layer names "Flip card", and `knownGaps()` returns empty on all three grids, so **no grid prints a "not drawn yet" line on any route**. The settings copy and the console agree again, which is the disagreement polish-4 handed over. The band's shape is now broken by a different row: N1 below |
| N4 | The View-mode minimiser row kept the voice slip R8 removed | **Closed** | Deployed: "Collapse the row of view-mode buttons into one icon with a chevron that opens the rest. Off is Stash's own row of buttons." Swept over the whole section's rendered text: **0** matches for `\w + \w`, **0** matches for "Disable to ...", 0 em dashes, 0 en dashes, 0 emoji, 0 Americanisms, and 0 hits for backdrop, GPU, janky, MIME, `data:image`, CSS, DOM, WebGL, canvas, React, localStorage, GraphQL, bundle, render, viewport, texture, shader or mutation |
| N5 | Tabbing through the panel walks into the preview card's own links | **Closed** | 30 real `Tab` presses from a seeded start on the first accent swatch, `focusin` recorded: **31 stops, 0 inside `.refract-preview-cards`, 0 links out of Settings** (was 6 and 5, at stops 16 to 21). The static scan over the same section agrees: 67 tabbables, **0** inside the preview cards, **0** links. The slot editor's three hit zones, the three element hits, the three chips, the presets and the segmented buttons are all still reached |
| N6 | The customiser's kind tablist is half the ARIA tab pattern | **Closed** | `role="tablist"`, two `role="tab"` with `aria-selected` true and false, `aria-controls="plugin-refract-card-preview"` on both, **one** `role="tabpanel"` with `aria-labelledby` pointing at the selected tab, roving `tabIndex` **[0, -1]**, and the group costs **1** tab stop in a real Tab walk. Real keys: ArrowRight moves selection and focus to Performer card and the stage to `refract-preview-kind-performer`; ArrowRight twice wraps back to Scene card; ArrowLeft wraps the other way; Space still activates. Zero errors on every one |
| N7 | Two filed numbers narrower than the control | **One closed, one still narrow** | The accent row's own overflow is **0** at all five widths in both modes (`scrollWidth - clientWidth` on `.refract-accent-swatches`, ten cells, was 7 at 1440 and 968). The ledger's switch-target row now reads "41 to 43 by 25 to 26"; I hit-test **41 x 24** at 1440 on five rows and **41 x 25** at 390 on the same five, walking `elementFromPoint` out from the `.custom-switch` box's own centre. The drawn `::before` is **41.2969 by 24.0781px** at every width, which is where the 24 comes from. The range still excludes a reading I get on every row at the design width. N7 below |

**Tally: 6 of 7 closed outright, N3 closed by a later ruling that replaced the
fix, N7 half closed.** Nothing regressed. Two of the closed fixes made
something new visible: N3's replacement left the Home page rows row as the odd
one out (N1 below) and N2's fix covered lite but not the reduced-transparency
arm of the same cascade (N6 below).

### 2b. Round-3 and earlier rows carried forward

| # | Row | Verdict | Evidence |
|---|---|---|---|
| N1 (r2) | Inert help fails the contrast floor | **Still closed** | From the rendered PNG, ink core (darkest 0.4 per cent of the region in light, lightest in dark) against the region's own modal pixel, on the text's own `Range` box rather than the element box. Dark on `rgb(33,33,33)`: inert heading **6.16:1**, inert help **5.44**, inert note **5.11**, live heading 13.55, live help 5.38. Light on `rgb(254,254,254)`: inert heading **4.70**, inert help **5.53**, inert note **4.57**, live heading 16.20, live help 5.53. Every reading clears 4.5; the tightest on the surface is the inert note in light at 4.57, peak pixel 5.61. The band eyebrow measures **5.86** dark and **6.95** light against round 4's 5.86 and 6.94, and is the 6.13 recipe exactly: 10.08px, 600, 0.8064px tracking, uppercase, `rgba(255,255,255,0.55)` over the modal ground |
| N2 (r2) | The Previews drawer forgets it was open | **Still closed, and it never syncs** | Cold: `[true, false, false]`, no `*Open` key in localStorage. A real pointer press on the drawer's summary opens it, writes `refract.previewsOpen=1` and fires **0** `configureUISetting`. A real link click to `/performers` (section absent), then `history.back()`: the panel returns at `/settings?tab=interface` with **20 rows, the drawer still open, the switch still off, the key still `"1"`, 0 rows overflowing and 0 document overflow**. No drawer key in the 1,805-character write body |
| N4 (r2) | Two switches at the left edge, fourteen at the right, below 968 | **Still closed** | One track offset per width across all nine preview switches, ten cells, resizing up from 390 in dark and down from 1600 in light: 15.0px from the row's right edge at 1440 and 968; one left-aligned offset at 807 (418.2 from the right, that is the stacked layout), 600 (262.9) and 390 (196.9). One value per cell, never two |
| N5 (r2) | No `aria-describedby` | **Still closed** | 17 of 17 inputs carry it and every token resolves to an element that has text. Round 4's "every target resolves" reproduced, with the correction that the two inert rows carry a **two-token** list (`...-why ...-help`), so a check that passes the whole attribute to `getElementById` reports a false failure; mine did on the first pass |
| S2, S8, S11 (r1) | Inert under a real pointer; the battery; focus and keys | **All still hold** | S2: a real `Input.dispatchMouseEvent` press and release at the inert Tag track's own centre (1159, 508) and the Group track's (1159, 653) leaves both `checked: true`, writes no key, leaves the swallow count at 1 (stash-tv alone) and leaves focus on `BODY`; the same press at the same x on the live Studio track 121px above flips it to `false`, writes `refract.ownStudioPage = "0"`, fires exactly one swallowed `configureUISetting` and focuses the input. Hover is `cursor: not-allowed` on the two inert tracks and `default` on the live one. S8: the full battery, section 2c. S11: `:focus-visible` on a live switch's track is `outline: rgb(192,132,252) solid 2px` at offset 2px at 1440 and at 390, and the two disabled inputs cannot take focus (`.focus()` leaves the active element where it was) |
| Ledger | `refract.pcHideRating` | **Still absent** | Not in the 1,805-character write body, not among the server's 52 keys |

### 2c. The inventory the two build lanes named

Every claim in `polish-final`'s rulings 1, 2 and 4 and `polish-4`'s gate,
re-measured here. Ruling 3 is the performer card's back and belongs to the grid
lane's reviewer; I did not exercise it.

| Claim | Lane's number | Mine |
|---|---|---|
| Nine routes draw from an absent key | 5 owned pages, 3 canvas grids, tag and group inert | **Same.** `/performers/265` owned + `refract-pr-host`, `/studios/1170` owned + `refract-sr-host`, `/` front canvas 3, `/performers` grid canvas 1, `/scenes` grid canvas 1, `/studios` entity canvas 1 (measured twice per mode after a wait on `.studio-card,canvas`; a wait that resolves too early reads 0 and is a probe artefact, not a fallback) |
| Zero boot writes on every route | 0 `sw(refract)` in 9 of 9 | **Same.** Every cold load in this report: `swallowed: 1`, and the one is stash-tv's `ConfigurePlugin` (2,303 characters, named in full). `configureUISetting` count **0**. Ten width-and-mode cells, five repeat cold loads, and eight route loads |
| Nine rows render checked with the key ABSENT | 9 of 9 | **9 of 9**, on five consecutive cold loads, and on all ten width-and-mode cells |
| A flip off writes `"0"`, a flip back writes `"1"`, one sync each | 7 live rows, 14 syncs | **Same, key by key.** Section 2d |
| The inert rows write no key and fire no sync | yes | **Same**, under a synthetic `.click()` and under a real pointer press |
| The body carries the explicit value | `own*=1`, `webgl*=1`, tag and group ABSENT | **Same.** Final body 1,805 characters carrying `refract.ownScenePage="1"`, `ownPerformerPage`, `ownStudioPage`, `ownFrontPage`, `webglSceneGrid`, `webglPerformerGrid`, `webglEntityGrids`, all `"1"`, and **no** `ownTagPage`, `ownGroupPage`, `previewsOpen`, `suggestionsOpen`, `customiserOpen` or `pcHideRating`. The body grows 1,626 to 1,805 characters as each key is first written, which is the "nothing migrates" claim visible as a number |
| An explicit `"1"` behaves like unset | asserted | **Verified.** `/performers/265` with the key pinned `"1"`: `refract-owned-performer`, `refract-pr-host=1`, identical to the unset run. Same row checked on the panel |
| `"0"` still means off | 9 of 9 stand down | **Verified** on the surfaces I could reach: `/performers/265` with `"0"` pinned draws no owned class and no host; a Home page rows flip to `"0"` mid-session then a real link click to `/` gives **0 canvases and 195 performer + 75 scene DOM cards** against 3 canvases and 16 + 8 hosts with the key absent |
| Light mode: five pages keep it, three surfaces hand back, entity grids keep drawing | table | **Same.** `/performers/265` and `/studios/1170` owned in light; `/` 0 canvases and 195 + 75 cards with `falling back to the theme front page: light mode`; `/performers` 0 canvases and 40 cards with `falling back to the DOM grid: light mode`; `/scenes` the same; `/studios` **canvas 1 in both modes** |
| The drawer is renamed | "Pages and lists Refract draws" | **Verified**, in the DOM and as the DisclosureTriangle's accessible name |
| The intro is the new one | quoted | **Verified verbatim**, 434 characters, and it is **visible while the drawer is closed** (`display: block`, `visibility: visible`, 67 x 686 at 1440), so the default-state sentence and the way back read without opening anything |
| The three list rows carry no gap clause, no replacement sentence, no boast | yes | **Verified.** No "not drawn yet", no "Nothing is missing" anywhere in the section's 6,093 characters of rendered text |
| Tag and group checked and disabled, with the `why` note | yes | **Verified** in the DOM and on the tree: `disabled: true`, `focusable: false`, and the description opens "Your Stash cannot hand this page over yet" before the help |
| The keybind line | "The rating and edit keys work on these pages too." | **Verified**, and it is the ruled string from review3-settings R5, not a new claim |
| Every row's copy off the accessibility tree | ten controls | **Verified**, all ten, verbatim: the drawer plus nine checkboxes, correct roles, correct names, help as the `description` |
| The longer heading fits at every width | one line, six cells | **One line at ten cells**, both modes, heading box 686.02 / 584.02 / 463.27 / 308.02 / 242.02 by 16.80, `headingClips` false and `summaryClips` false everywhere |
| Em dashes and emoji in the drawer | 0 and 0 | **0 and 0 over the whole section**, not just the drawer |
| es2022, no globals leaked | six configs changed, `grid` and `pages-front` still leak | **Better than the log: nothing leaks in the deploy.** All nine deployed bundles begin at byte 0 with `(function`, so there is no top-level declaration before the first IIFE in any of them, and each closes by assigning exactly one namespace (`this.RefractGrid`, `this.RefractFront`, `this.RefractSceneGrid` and so on). The two the log names as still leaking do not, on these bytes |
| The nine bundles read an absent key as on | one line per bundle, handed to the overseer | **All nine landed.** `readSetting(KEY) !== "0"` in the five `pages-*` bundles at lines 1082, 107, 924, 884 and 1138; `getItem(K)!=="0"` in the four minified ones. `refract.js` answers all nine through `refractOwnedSurfaceOn` |
| polish-4's ten-cell gate | 20 rows, 0 overflow, 0 errors, swatch row 0, `aria-pressed` tracking the mode, tablist `[0,-1]`, 1 tabpanel, 0 preview tab stops | **Reproduced cell for cell**, with the resize sweep run through all five widths before each cell rather than at one size |

### 2d. The battery, row by row

`/settings?tab=interface`, cold, no seed, drawers opened by prescript, each of
the nine clicked off and then back on with 1.8s between clicks so the sync
debounce cannot coalesce two flips into one write.

| row | key | checked with key absent | flip off | flip on |
|---|---|---|---|---|
| Scene page | `refract.ownScenePage` | yes | `"0"`, 1 sync | `"1"`, 1 sync |
| Performer page | `refract.ownPerformerPage` | yes | `"0"`, 1 sync | `"1"`, 1 sync |
| Studio page | `refract.ownStudioPage` | yes | `"0"`, 1 sync | `"1"`, 1 sync |
| Tag page | `refract.ownTagPage` | yes, **disabled** | no key, **0** syncs, stays checked | no key, **0** syncs |
| Group page | `refract.ownGroupPage` | yes, **disabled** | no key, **0** syncs, stays checked | no key, **0** syncs |
| Home page rows | `refract.ownFrontPage` | yes | `"0"`, 1 sync | `"1"`, 1 sync |
| Scene list | `refract.webglSceneGrid` | yes | `"0"`, 1 sync | `"1"`, 1 sync |
| Performer list | `refract.webglPerformerGrid` | yes | `"0"`, 1 sync | `"1"`, 1 sync |
| Studio, tag, group, gallery and image lists | `refract.webglEntityGrids` | yes | `"0"`, 1 sync | `"1"`, 1 sync |

**14 `configureUISetting` writes in the run** (7 rows x 2 flips), 15 swallowed
operations in total including stash-tv's, **0** reaching the server, **0**
errors, and all nine checkboxes back where they started. Each write body names
the flipped key at the value the click meant, and no other key changed value in
the same body.

---

## 3. New findings, ranked by how often a user meets them

### N1. The Home page rows switch does nothing in light mode, and it is the only row in its band that does not say so

**Steps.** Light mode on. `/settings?tab=interface`, open "Pages and lists
Refract draws", read the four rows of "Lists drawn in one piece". Then open the
home page.

**Measured**, 1440, no key set, the mode genuinely on rather than toggled:

| route | dark | light | the console on the light run |
|---|---|---|---|
| `/` | 3 canvases, 16 performer + 8 scene hosts, `body.refract-owned-front` | **0 canvases, 195 performer + 75 scene DOM cards, no owned class** | `[refract-front] falling back to the theme front page: light mode` |
| `/performers` | 1 canvas, 20 hosts | 0 canvases, 40 DOM cards | `[refract-grid] falling back to the DOM grid: light mode` |
| `/scenes` | 1 canvas, 40 hosts | 0 canvases, 40 DOM cards | `[refract-scenegrid] falling back to the DOM grid: light mode` |
| `/studios` | 1 canvas | **1 canvas, still drawing** | `[refract-entitygrids] studio: drawing the WebGL grid` |

And the four rows' fallback clauses:

| row | names light mode |
|---|---|
| Home page rows | **no clause at all** |
| Scene list | "Falls back to the 1.24 list on the Classic scene card and in light mode." |
| Performer list | "Falls back to the 1.24 list on the Classic performer card and in light mode." |
| Studio, tag, group, gallery and image lists | no clause, and correctly so: it draws in light |

So a light-mode user has a switch that is on, that they cannot make do
anything, and whose help never mentions the one condition that is stopping it,
while the row directly beneath it names exactly that condition. This is not a
regression: `polish-final` says "The home page row is unchanged. `front-adopt`
says so itself: its help never listed gaps", and that was true when the row was
one of nine opt-ins nobody had turned on. With the switch on by default it is
the first of the four rows a reader meets and the only one whose promise a
light-mode reader cannot verify.

The intro does carry the generic version ("each one falls back there by itself
when it meets something it cannot draw"), which is why this is a missing clause
rather than a false statement. But light mode is not an obscure condition: it
has its own control nine rows above in the same panel, and `polish-final`'s own
argument for adding the light clause to the Performer list row was that the row
"was under-stating a fallback a reader would actually meet". The home page is
the route a user meets most.

**What should happen.** One clause on the Home page rows row, the same shape as
its two neighbours: "Falls back to the rows you have in light mode", or
whatever the 1.24 wording settles to under N2.

**Rule.** 6.21, a control says what it does, and the band shape rounds 2, 3 and
4 each argued for and `polish-final` kept on the two rows beside it.

**Fix.** Design (copy), one clause.

### N2. The way back is named by a version number, three times

**Steps.** `/settings?tab=interface`, any width, any mode. Read the drawer
summary without opening it.

**Deployed**, verbatim from the accessibility tree:

> Refract draws these pages and lists itself instead of restyling Stash's. They
> are all on. Turn one off and **its 1.24 page or list** comes back, and each
> one falls back there by itself when it meets something it cannot draw.

and, on two rows, "Falls back to **the 1.24 list** on the Classic scene card
and in light mode". Three occurrences of `1.24` in the section's text; the
sweep finds no other version number anywhere in it.

The reader this panel is written for is somebody who has just turned Refract on
and is looking at nine switches that are already on, asking what they do and
how to undo them. If they installed at 1.25.0 they never saw 1.24, so the
destination is named by something they have no memory of. If they upgraded from
1.24 the sentence is decodable, but it is still a statement about release
history rather than about what will be on their screen, and it goes quietly
false the day the theme's restyled page changes under a 1.26 that does not
revisit this string.

The intro's own first sentence already supplies the right noun: Refract draws
these pages "instead of restyling Stash's", so the off state is the restyled
one. "Turn one off and Refract goes back to restyling Stash's own page" says
the same thing without a version, is true whatever the release number is, and
uses the contrast the sentence before it has just set up.

**What should happen.** Name the destination by what it is. Three strings.

**Rule.** 6.21: labels and help name what the user controls in their
vocabulary, not the implementation's. A release number is the project's
vocabulary.

**Fix.** Design (copy), three strings.

### N3. "They are all on" is not true of the two rows a reader cannot touch, and the sentence after it is not true of them either

**Steps.** Open the drawer on any Stash shipping today. Read the intro, then
the Tag page and Group page rows.

The intro says "They are all on. Turn one off and its 1.24 page or list comes
back." The Tag page and Group page rows are checked and **disabled**: measured
`disabled: true` and `focusable: false` on the tree, a real pointer press at
the track's own centre changes nothing, and `cursor: not-allowed`. A reader
cannot turn either off, and there is no page for either to come back to,
because neither was ever drawn.

The rows themselves are honest ("Your Stash cannot hand the tag page over yet,
so there is nothing for this switch to change until a later Stash release adds
it", plus the note beside the track). The intro is the part that generalises
over nine rows when it is true of seven. `polish-final`'s reasoning for
rendering the two checked is sound and I am not re-opening it: the preference
is on and the Stash cannot act on it. The intro should say the same thing it
does.

**What should happen.** One qualifier, for instance "They are all on where your
Stash supports them", or a sentence naming the two.

**Rule.** 6.21, and P8: do not claim more than the theme knows.

**Fix.** Design (copy), one clause.

### N4. The two inert rows open by describing a page this Stash cannot draw

**Steps.** Same two rows. Read them left to right, the way a sighted reader
does.

Deployed, Tag page: "**Refract draws the tag page instead of restyling Stash's:
parent tags move above the name, and the two counts follow whichever tab is
open.** Your Stash cannot hand the tag page over yet, so there is nothing for
this switch to change until a later Stash release adds it."

The first 137 characters describe, in the present tense, a page the reader
cannot get. The disclaimer is the second sentence, at 11.2px, and the `why`
note that says it plainly sits in the right-hand column at 14px, level with the
start of the help rather than before it. On the accessibility tree the order is
the other way round and correct: the description opens "Your Stash cannot hand
this page over yet" and the feature description follows. A sighted reader gets
the reverse of what a screen-reader user gets.

The Group page row is the same shape and longer: 419 characters of help with
the disclaimer last.

**What should happen.** Lead with the condition and follow with what will
happen when it lifts, which is the order the tree already announces and the
order 6.22 rule 2 implies for a state that is not available yet.

**Rule.** 6.21 and 6.22.

**Fix.** Design (copy), two strings reordered.

### N5. The drawer that explains the release is the last block on the panel and shut

**Steps.** `/settings?tab=interface`, cold. Do not scroll.

**Measured**, cold loads with no opener prescript:

| | 1440 x 1000 | 390 x 844 |
|---|---|---|
| Refract section top | y 112, first block in the tab | y 698 |
| drawer summary top | **y 1625, 1.63 screens down** | **y 3148, 3.73 screens down** |
| drawer state on five cold loads | `[true, false, false]` | same |
| which drawer is open | **Card customiser** | Card customiser |

So on a phone the block that says what Refract now draws, that it is all on,
and how to turn any of it off, is nearly four screens below the top of the tab,
closed, under a Card customiser that is open by default and is the tallest
block on the panel. The `#refract` hash on the plugin panel's pointer note does
not help here: it lands on the section, which is already at the top.

This is softened, and I nearly did not file it: the drawer's whole 434-character
intro renders while the drawer is closed, so the news is legible as soon as the
reader reaches it. So the finding is about reaching it, not about reading it.
Two shapes would fix it without a redesign: open this drawer rather than the
customiser on a cold load with no `*Open` key, or put it above the Suggestion
Box and the Custom logo row.

**Rule.** P6 read for order rather than for reachability, and the brief's own
framing that this section is the one place a user learns what changed.

**Fix.** Design, or a ruling that says the position is deliberate.

### N6. Reduced transparency leaves four frosted badges inside the panel that lite mode now strips

**Steps.** `prefers-reduced-transparency: reduce` emulated. `/settings?tab=interface`,
1440, dark. Look at the performer card in the Card customiser preview.

**Measured**, every element inside `#refract-settings-section` whose computed
`backdrop-filter` is not `none`:

| run | count | the four badges |
|---|---|---|
| baseline dark | 13 | `blur(6px)` |
| `prefers-reduced-transparency: reduce` | **10** | **still `blur(6px)`** |
| lite mode, class held at boot | **0** | stripped, which is N2's fix |

The ten are the duration pill, the performer popup, two tier labels, the
favourite button, the flip button, and `.stash-perf-rating`,
`.stash-perf-age`, `.stash-perf-ocount` and `.stash-perf-scenes`. All four
badges have `background-color: rgba(0,0,0,0)`, so the blur is the whole effect:
a reader who asked the platform for less transparency still gets four
transparent badges frosting the image behind them.

This is the other arm of round-4 N2 and the same cascade. `15_lite.css` now
names those badges with `.refract-lite` in the card rule's own chain at
(0,5,1), which is exactly right and the comment beside it says so. The
`prefers-reduced-transparency` block in `01_tokens.css:400` names eight
surfaces (`.navbar`, `.card`, `.grid-card`, `.dropdown-menu`, `.modal-content`,
`.toast`, `.detail-header`, `.detail-group`) and never reaches these badges, so
`16_playing_card.css:536` wins there for the reason it won in lite.

Ranked here rather than higher because the reduced-transparency contract has
never claimed to strip every blur the way the lite sheet does, so this is a gap
in a defined behaviour rather than a broken promise. It is on this surface
because the customiser draws a real performer card; the rule is theme-wide.

**What should happen.** Either the token sheet's reduced-transparency block
names the badges the way the lite sheet now does, or the ledger records that
reduced transparency deliberately keeps them.

**Rule.** P5, degrade in tiers, and 10.3's reduced-transparency item.

**Fix.** Build, one selector, or a ledger row.

### N7. Three filed facts the shipped build has moved past

None is visible to a user; each will mislead the next person who reads the
file, which is the case rounds 2, 3 and 4 all made and the fix lanes accepted.

- **`LEDGER.md`: "The canvas grids ship as PREVIEWS in 1.25.0, with three
  things a user can do on the DOM card that a canvas card does not draw ...
  Every switch is opt-in and defaults off, and the gap is the reason it stays
  that way rather than becoming the default."** Every one of those clauses is
  now false: the switches default on, and on `/performers` the canvas grid
  draws 20 flip controls, 34 Ascension nodes and a "Flip card" hit, with
  `knownGaps()` empty on all three grids so no route prints a gap line.
- **`LEDGER.md`: "Hover popovers behind a card's counts are absent on every
  canvas grid ... Listed in the settings copy and the console."** The settings
  copy no longer lists it, by ruling 2, and neither does the console. The row's
  detail about the `title` fallbacks may still be worth keeping; the first
  sentence is not true of this build. The same section's "What is left is the
  entity grids' switch help text in `refract.js`, which still says three
  things" is moot: the clause is gone.
- **`LEDGER.md`: the switch target "41 to 43 by 25 to 26".** I hit-test
  **41 x 24** at 1440 on the Tag, Group, Studio, Scene page and entity-lists
  rows, and 41 x 25 on the same five at 390, walking out from the
  `.custom-switch` box's own centre. The drawn `::before` is 41.2969 by
  24.0781px at every width, so 24 is what the rounding gives at the design
  width. The range polish-4 corrected to still starts at 25 on the short axis.

**Fix.** Three edits to one document.

---

## 4. The ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, checked on
the deployed build.

- **"The settings switch's touch target is 41 to 43 by 25 to 26"** (Inherited
  from Stash). Still true in substance and still narrow by one on the short
  axis. See N7. The 44px floor is still missed on the short axis on every
  reading, which the row says.
- **"The Previews drawer's 2 per cent white fill is inert in light mode"**
  (Inherited from Stash). Not re-measured this round; nothing in this build
  touched the fill and round 4's reading stands. The drawer still reads as a
  drawer in both modes in the screenshots taken here.
- **"Two keyboard divergences on the owned pages, accepted as unstated in the
  UI"** (filed by polish-3). Correct: the panel still says only "The rating and
  edit keys work on these pages too". I did not re-measure the divergences.
- **"Reorders glide rather than snap"** (deferred by polish-3). Still on the
  Group plugins row, as the ruling says. Not re-flagged.
- **"Hover popovers behind a card's counts ... listed in the settings copy and
  the console"** and **"The canvas grids ship as PREVIEWS in 1.25.0 ... every
  switch is opt-in and defaults off"**. Both contradicted by this build. N7.
- **"Six lanes' dev plugins are live on this Stash"** (found by
  settings-fixes-2, reduced to two by round 4). **Now empty of dev plugins.**
  `C:\Users\ethork\.stash\plugins\` holds no `refract-*-dev` directory:
  `refract-scenefix3-dev`, `aaa-refract-scenefix3-dev-css` and
  `refract-zzzz-gridback2-dev` are all gone. `refract-cards` is still
  installed, and it is inert with respect to this panel: no match for
  `refract-settings-section`, `plugin-refract-`, `refract-setting-` or
  `refract-accent-` in its JS or its CSS, and the only keys it names are
  `refract.apiKey`, `refract.ratingSystemType` and five `refractCards.*`, none
  of the nine. This row can close for the release, with `refract-cards` noted
  as the known card-conflict plugin rather than as a measurement hazard.

New rows this review would add:

- **The Home page rows switch is inert in light mode and its help does not say
  so** (N1), while the two rows beneath it name the same condition. Copy.
- **The way back is named as "the 1.24 page or list" in three strings** (N2),
  which is a release number standing in for a thing and will need an edit every
  release it survives.
- **`prefers-reduced-transparency` keeps `blur(6px)` on the playing card's four
  performer stat badges** (N6), for the same cascade reason lite did before
  polish-4 fixed the lite arm: `16_playing_card.css:536` at (0,4,1) against the
  `01_tokens.css:400` block, which names eight surfaces and not these.
- **The section's drawer is the last block and shut, 1.63 screens down at 1440
  and 3.73 at 390** (N5). If that is deliberate it should be dated.

---

## 5. What passed, so the fix lane does not re-verify it

- **Structure, five cold loads, byte-for-byte identical except the preview's
  text length**: 1 `#refract-settings-section`, 20 `.setting` rows, 3
  `<details>` at `[true, false, false]`, 17 inputs of which 16 are checkboxes
  and 2 disabled, 17 of 17 carrying a resolving `aria-describedby`, the two
  bands "Pages Refract draws itself" and "Lists drawn in one piece", the same
  20 headings in the same order, all nine preview switches checked, 0 rows
  overflowing, `documentElement` horizontal overflow 0, 0 uncaught errors and
  1 swallowed write (stash-tv).
- **The ten-cell gate**: 1440 / 968 / 807 / 600 / 390 in dark and light, each
  cell reached by a resize sweep through all five widths (ascending in dark,
  descending in light) so a breakpoint crossing is exercised in both
  directions. Every cell: 20 rows, 0 rows overflowing, 0 document overflow,
  `.refract-accent-swatches` overflow 0, the drawer heading on one line and not
  clipping, nine checkboxes checked, one track offset for all nine, 13 blurred
  elements, 0 errors, 1 swallowed write and 0 `configureUISetting`.
- **The battery**, section 2d, and every checkbox back where it started.
- **The write body read in full**, straight off the shared guard now that it
  slices at 4,000 rather than 160.
- **A switch flipped off takes effect on the next navigation, in one session,
  without a reload.** Home page rows off, then a real pointer click on the
  navbar's home link: 3 canvases and 24 hosts become 0 canvases and 270 DOM
  cards, and `body.refract-owned-front` is gone.
- **Navigation out and back.** Drawer opened, a switch flipped, a real link
  click to `/performers` (section absent, canvas grid drawing), `history.back()`:
  the panel returns with 20 rows, the drawer still open, the switch still off,
  the keys intact, 0 rows overflowing and 0 document overflow.
- **Nothing writes on boot and nothing reaches the server.** 52 `refract.*`
  keys before the first run and after the last, no `own*`, no `webgl*`, no
  `*Open`, no `pcHideRating`, accent still `purple`, light and lite still `"0"`.
- **Keyboard.** House focus ring (`outline: rgb(192,132,252) solid 2px`, offset
  2px) on the live switch tracks at 1440 and 390; the two disabled inputs
  cannot take focus; 0 tab stops inside the preview cards over 30 real Tab
  presses; the kind tablist costs one stop and answers ArrowLeft, ArrowRight
  (both wrapping), Space and Enter.
- **Voice.** 0 em dashes, 0 en dashes, 0 emoji, 0 "`\w + \w`", 0 "Disable to",
  0 Americanisms, 0 hits on eighteen implementation words, sentence case on all
  24 headings except "The Suggestion Box", which is a proper name.
- **Lite mode and reduced motion.** Lite held at boot: 0 blurred elements,
  `getAnimations()` 0, 20 rows, 0 overflow, 0 errors. Reduced motion plus
  reduced transparency: `getAnimations()` 0, the switch track's transition
  `none`, 20 rows, 0 overflow, 0 errors, every other measured value identical
  to baseline except the blur count, which is N6.
- **Contrast.** Section 2b. Every reading clears 4.5 in both modes, from
  rendered pixels against each region's own modal ground.
- **The bundles.** All nine read an absent key as on, all nine declare nothing
  at global scope before their IIFE, and each exports exactly one namespace.

---

## 6. What I could not exercise, and why

- **The light/dark toggle under a real key press.** `stamped.sh` asserts the
  mode the run asked for and retries when it disagrees, so a run that presses
  Space on this button ends in the other mode and is discarded. Its attributes
  are now measured in both modes off the tree, and its 45 x 45 band is measured;
  the activation is not. This is round 4's constraint unchanged.
- **A `checked` state read off the accessibility tree.** `PROBE_AX_SEL` prints
  role, name, description, disabled, pressed, selected and focusable, and not
  `checked`, so "nine rows render checked" is a DOM reading throughout. The
  tree does confirm all nine are `checkbox` and that two are `disabled`. One
  more property in the shared probe would close it.
- **The two inert previews' actual surfaces.** No Stash exists on which the tag
  or group override point is present, so nothing about those two pages was
  measured. Only the switch's inertness was, and the console still names the
  upstream change: "GroupPage not patchable on this Stash ... The override
  point arrives upstream in 3050d900 (PR 6967)".
- **Ruling 3, the reduced-motion card back.** It is the performer card's
  dossier and belongs to the grid lane's round-5 reviewer. My reduced-motion
  runs were on this panel and measured only what the panel shows.
- **The full inventory behind "Same cards".** I verified that no grid reports a
  gap, that the performer grid draws the flip control and the Ascension nodes,
  and that the three bundles now carry `HoverPopover` and `TagLink`. Whether
  each popover opens with the same content as the DOM card's is the grid
  reviewers' measurement, not mine, and the settings copy's truth rests on it.
- **The eight accent presets and the seven light presets.** Every contrast
  number here is the purple preset, which is what this box is set to. The
  figures are neutral ink over a neutral ground and do not move with the
  accent, and the focus ring is measured as following the accent rather than
  hard-coded, which is the P2 question.
- **A real touch device.** The 41 x 24 to 41 x 25 and the 44 x 45 are hit tests
  in a headless Chrome at DPR 1, not a finger.
- **A full page reload in one session.** `location.reload()` kills the CDP
  target mid-run, so "reload" here means a fresh cold load through the probe,
  of which this report carries more than forty.

---

## 7. Environment notes, not this surface's

- Every run in this report ended with **zero uncaught errors**, including the
  eight that routed to `/`, `/performers`, `/scenes`, `/studios`,
  `/performers/265` and `/studios/1170`. The two `stashUserscriptLibrary`
  throws and the `ScenePlayer` null `querySelector` the ledger records belong
  to scene routes, which this report did not visit.
- **One `console.error` per load**, always the same one: Apollo complaining
  that the write guard swallowed stash-tv's `ConfigurePlugin`. It is the
  guard's own artefact and is not the theme's.
- The one swallowed write on every load is stash-tv's `ConfigurePlugin`, 2,303
  characters, named in full in the output.
- **No dev plugin is installed any more.** `refract-cards` is, and is inert
  here; see section 4.
- `refract.yml` line 50 carries an em dash in the `accent` setting's
  `description`. It does not reach a user: the plugin panel is replaced by the
  pointer note, and a sweep of `/settings?tab=plugins` finds three em dashes on
  the page, all of them in other plugins' descriptions. Worth fixing the next
  time the manifest is opened, not worth a deploy.
- `%TEMP%` holds **9** leftover `refract-probe-<pid>` Chrome profile
  directories. polish-4's note that the harness never deletes its own profile
  is still true; the count is small because someone swept. I deleted none,
  because the filter is not lane-safe.
