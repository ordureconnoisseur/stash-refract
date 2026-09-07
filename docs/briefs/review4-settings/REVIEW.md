# review4-settings

Round 4 on the Refract section of Settings > Interface, on the deployed
v1.25.0 candidate. The lane that built it is `settings-regroup`; the lanes
that acted on rounds 2 and 3 are `settings-fixes-2` and `polish-3`
(`docs/briefs/polish-3/BUILD_LOG.md`); the round-3 review is
`docs/briefs/review3-settings/REVIEW.md`.

Build measured throughout: deploy dir `C:\Users\ethork\.stash\plugins\refract\`,
`refract.js` md5 `8ccf13987c12c94459e86bc2a9ee240a`, sha256 prefix
`ca92f4134aac`, `DEPLOYED_FROM.txt` naming `FULL TREE 5ce3b53 entity-pages
(overseer, v1.25.0 candidate after fix round 3) 2026-09-07 06:42, parity
50/50`. The harness fingerprint of the whole deploy dir was `c594d0baaf09`
on every run in this report. `polish-3` at `7e4aa04` is an ancestor of
`5ce3b53`, so every fix in that build log is in the build measured here.
`entity-pages` has since moved to `c41508d`, docs only.

Rig: own copies of `probe.js` and `stamped.sh` on port 9248,
`PROBE_LANE=review4-settings`, every run carrying `pre-errs.js`,
`pre-logs.js`, `pre-guard.js`, `pre-clear.js` and exactly one seed. The
shared probe now prints `description` in `PROBE_AX_SEL` and sends Space and
Enter with their text, which are the two rig gaps round 3 and polish-3
reported; both are used below, so the accessible description and the
keyboard contract are read from Chrome rather than inferred from the DOM.

Three prescripts of my own, appended after the seed, all read-only:

- `pre-r4-open.js` sets `details.open = true` on the three drawers as soon
  as the panel renders, because `PROBE_AX_SEL` runs before the expression
  and a control inside a closed `<details>` is not in the accessibility
  tree. Without it, fifteen of the seventeen helper-built controls report
  `role: none` and an empty name, which reads exactly like a missing label.
- `pre-r4-bodycap.js` records the full body of every `configureUISetting`
  call, wrapped after `pre-guard.js` so the guard still swallows and still
  counts. The shared guard truncates at 160 characters and the write is
  1,894 characters long.
- `pre-r4-focus.js` focuses one named control so a real key press has
  somewhere to land.

The toggle battery ran twice under two seeds, as in round 3: battery A
carried `pre-ownScenePage-off.js` and is valid for fifteen rows, battery B
carried `pre-own-off.js` and is valid for the Scene page row. A seed pins
one key on `Storage.prototype`, which makes that one switch look inert.

Server state, read before the first run and after the last: **52**
`refract.*` keys, `refract.accent` still `purple`, `refract.lightMode`
still `0`, and no `own*`, no `webgl*`, no `*Open`, no `refract.pcHideRating`
at either reading. Nothing this lane did reached the server.

---

## 1. Verdict

Yes, this switch shelf is safe to ship as the default: all eight round-3
findings are closed or closed-and-ruled on the deployed build by my own
measurements, sixteen switches flip through the guard and return to their
start with one swallowed write each and none reaching the server, twenty
rows sit inside their own boxes at five widths in both modes with zero
horizontal overflow of the document, and twenty-eight runs across five
widths, two modes, lite, reduced motion and reduced transparency reported
zero uncaught errors. What would embarrass the author first is the Lite
mode row's own promise: it now says "Turn off the frosted backgrounds", and
two rows below it, inside this panel's own live preview, four badges on the
performer card keep `backdrop-filter: blur(6px)` with lite mode genuinely
on, because `16_playing_card.css:536` is `!important` at specificity (0,4,1)
and beats `15_lite.css`'s universal `!important` at (0,2,1).

Second, and the thing this build's own fix makes newly visible: the round-3
R7 fix gave `aria-pressed` and the row's help to eight of the nine buttons
in the accent row. The ninth is the light/dark toggle, which is the only
control in the whole panel that is a two-state toggle with a visible state
(`.refract-light-toggle.is-active`, which my CSSOM sweep confirms matches in
light and not in dark) and no ARIA state at all.

Nothing here loses data, nothing writes without a click, the two rows that
cannot act stay inert under a real pointer press, the card preview falls
back to mocks without an error when its query fails, and the section
rebuilds intact with every switch held after a route away and a browser
back.

---

## 2. Re-verification of round 3

Every round-3 finding re-run on the deployed build by that review's own
steps and numbers, plus the round-2 rows it carried forward. My own figure
is beside the lane's where there is one.

| # | Round-3 finding | Verdict | Evidence |
|---|---|---|---|
| R1 | "Saved per browser" is not true of the accent | **Closed** | Deployed: "Click a swatch to apply instantly. Saved with your Stash settings, so every browser you open Stash in gets the same accent." Now true and measured both ways: the captured write body is 1,894 characters over 62 `refract.*` keys and carries `refract.accent`, and the server's `configuration.ui.refract` holds `refract.accent = purple` right now. Read back off Chrome's accessibility tree it is also the eight swatches' description, verbatim |
| R2 | The inert rows' note butts against the help | **Closed** | `.refract-setting-control-why` computes `padding-left: 21px` at 1440 and 968, `0px` at 807, 600 and 390. `Range.getClientRects()` per line box against the note's own rect, dark and light identical: 1440 Group **25.92px** (was 1.03), 1440 Tag **40.53px** (was 6.28), 968 Tag **26.05px** (was 0.74), 968 Group **22.46px** (was 16.58). The help line level with the note goes 1.03 to 25.92 and 0.74 to 29.72. Stacked, the note starts on the row's own left edge exactly where every other control does: note left equals cell left at 807 (276.34), 600 (224.59) and 390 (80.59). Four numbers identical to the fix lane's to the hundredth |
| R3 | The entity-grids row breaks the band's close | **Closed** | All four rows of "Lists drawn in one piece" now close the same way: "the next time you open the home page", "the next time a scene list loads", "the next time a performer list loads", "the next time one of those lists loads". The three named gaps are kept |
| R4 | At 390 the Custom logo field does not fit its row | **Closed** | At 390 the input computes `min-width: 0px` and `max-width: 100%`; its border box is 228.8 wide against a 258.8 content column and its right edge is 0.0px past the row. Row `scrollWidth` 259 against `clientWidth` 259 (was 267 against 259). **0 of 20 rows overflow their own box** at 1440, 968, 807, 600 and 390, dark resizing up from 390 and light resizing down from 1600, ten cells, and `documentElement.scrollWidth - clientWidth` is 0 in all ten |
| R5 | The summary promised keyboard parity the build log denies | **Closed, and the divergences filed** | Deployed: "Editing always uses Stash's own forms. The rating and edit keys work on these pages too." No claim of parity. The two divergences are a dated ledger row under "Two keyboard divergences on the owned pages, accepted as unstated in the UI" |
| R6 | Four selectors written for this panel match nothing, plus an empty at-rule | **Closed** | `card-elems` appears **0 times** in the deployed `css/` and 0 times in the deployed `refract.js`; the empty `@media (max-width: 800px) { }` is gone (3 empty blocks remain in the whole document, none of them Refract's). Independent live CSSOM sweep, every rule whose selector names this panel, both drawers open: **48 rules, 51 selector parts**; after setting aside the seven `:hover`, `:focus` and `:active` parts that no pointer was on, **49 match and 2 do not**, and both of those are state rules, one proved so by the mode flip (`.refract-light-toggle.is-active` matches in light, not in dark) and one minted at `refract.js:511` (`.refract-dock-grid-item.is-blocked`). Same 49 and 2 at 1440 and at 390 |
| R7 | The accent row carries no pressed state, no description and a 30 x 30 target | **Closed for eight of the nine buttons; the ninth is still exactly as round 3 found it** | Attributes, from Chrome's tree with the drawers open: nine `role: button`, all named, and the eight colour swatches report `aria-pressed` false on seven and true on the current accent, `aria-describedby="plugin-refract-accent-help"` on all eight, and the row's help as their accessible description verbatim. Target, by walking `elementFromPoint` out from each disc's centre until it stops resolving to that swatch: **44 x 45 at 1440 and 968, 44 x 44 to 45 at 390, all nine**, against 30 x 30 in round 3; the `::after` computes 44px by 44px on every one. Keyboard, real keys with the swatch focused by prescript: **Space on Blue gives `refract-blue` with Blue `aria-pressed=true`; Enter on Green gives `refract-green` with Green true**, one swallowed write each, nothing reaching the server, zero errors. The focus ring follows the accent (`rgb(96,165,250)` after blue, `rgb(74,222,128)` after green), which is P2 working. **The light/dark toggle has neither attribute**: `aria-pressed` null and `aria-describedby` null, while its visual state is real. N1 below |
| R8 | Three voice slips outside the nine previews | **Two closed, the third deferred by ruling, and a fourth of the same class untouched** | Lite mode and Custom logo are rewritten as the build log says, and the `code` element is gone, which is why the section's type ladder is now six pairs with no off-scale size. "Reorders glide rather than snap" is still on the Group plugins row and is a dated ledger row under polish-3, which is the ruling and not a defect. The View-mode minimiser row one line above it still reads "single icon + expand chevron" and "Disable to use Stash's original button group", which is the same "+" for "and" and the same implementation-imperative R8 removed from Lite mode. N4 below |
| N1 (r2) | Inert help fails the contrast floor | **Still closed** | Measured from the rendered PNG, ink core (darkest 0.4 per cent of the region's pixels in light, lightest in dark) against the region's own modal ground. Dark, ground `rgb(30,30,30)`: inert help **5.50:1**, inert note **5.42:1**, inert heading **6.30:1**, live help 5.50, live heading 14.37, band eyebrow 5.86. Light, ground `rgb(255,255,255)`: inert help **5.43:1**, inert note **5.34:1**, inert heading **4.67:1**, live help 5.43, live heading 16.48, band eyebrow 6.94. Every reading clears 4.5; the tightest on the surface is the inert heading in light at 4.67. Round 3's 5.51 dark and 6.16 dark for the same two are reproduced |
| N2 (r2) | The Previews drawer forgets it was open | **Still closed, both directions and at boot** | One session, real pointer on the summaries: cold `[true, false, false]`, both opened, keys written `previewsOpen "1"` and `suggestionsOpen "1"`, Performer page switched on, a real link click to `/performers` (section absent), `history.back()` and the panel returns at `/settings?tab=interface` with **20 rows, `[true, true, true]`, the switch still on and the keys still "1"**. Boot is controlled in both directions: seeded `previewsOpen=1, suggestionsOpen=0, customiserOpen=0` renders `[false, false, true]`; seeded `0, 1, 1` renders `[true, true, false]`. **No drawer key in the write body**, checked on the full 1,894-character body |
| N4 (r2) | Two switches at the left edge, fourteen at the right, below 968 | **Still closed** | Track left edge from the label rect plus the `::before` box, sixteen switches, drawers open, dark resizing up from 390 and light resizing down from 1600: at **1440 and 968 one offset, 20.6px from the row's right edge, all 16**; at **807, 600 and 390 one offset, 15.0px from the row's left edge, all 16**. Same ten cells, both directions |
| N5 (r2) | No `aria-describedby` | **Still closed, and now readable off the tree** | 17 of 17 helper-built controls carry `aria-describedby`, every target resolves and renders, and with the drawers open Chrome reports all 26 controls in the section by name with correct roles (16 `checkbox`, 1 `textbox`, 9 `button`), the two inert rows reporting `disabled: true` and naming the note first: "Your Stash cannot hand this page over yet Refract draws the tag page ...". This is the half round 3 could not take off the tree |
| N6 (r2) | The switch touch target, and the filed range | **Still open as a ledger row, and the filed range is still one pixel narrow** | Re-hit-tested by walking `elementFromPoint` out from each track's own centre: **41 x 25** on the Studio and Tag rows at 1440 and on Studio at 968, 43 x 25 and 43 x 26 on the Lite mode row, 42 x 25 at 390 on all three. The drawn `::before` is 41.30 by 24.08px at every width. The ledger still says "42 to 43 by 25 to 26"; round 3 asked for "41 to 43" and polish-3 did not amend it. N7 below |
| S2, S8, S11 (r1) | Inert under a real pointer; the battery; focus and keys | **All still hold** | S2: a real `Input.dispatchMouseEvent` press and release at the inert Tag track's own centre (1148, 2804) and the Group track's (1148, 2949) leaves both `checked: false`, writes no key, leaves the swallow count at 1 (stash-tv alone) and leaves focus on `BODY`; **the same press at the same x on the live Studio track 121px above flips it, writes `refract.ownStudioPage = "1"`, fires one write and focuses it**, so the null result is the control's. Hover is `cursor: not-allowed` on the inert track and `default` on the live one, which is what all 101 native Stash switches on the same page compute, so the live cursor is Stash's and the not-allowed is Refract's addition. S8: all 16 rows, on then off, across two seeds; 14 flip, write their own key at "1" then "0" and fire exactly one swallowed write each, 28 plus the stash-tv one, every checkbox back to its start; the 2 inert rows write nothing and fire nothing. S11: real keys, Space on a focused switch toggles it and writes its key, Enter does not, and `:focus-visible` is `outline: rgb(192,132,252) solid 2px` at offset 2 |
| Ledger | `refract.pcHideRating` | **Still absent** | Not in the 1,894-character write body, not among the server's 52 keys |

Tally: **8 of 8 round-3 findings closed** (R7 for the eight buttons it was
about, with the ninth in the same row still open as N1; R8 for the two
strings the ruling named, with the third a dated ledger row). **All eleven
round-2 and round-1 rows carried into round 3 still hold.** Nothing
regressed. Two of the closed fixes made something new visible, N1 and N4.

---

## 3. New findings, ranked by how often a user meets them

### N1. The light/dark toggle is the one control in the panel with a visible state and no ARIA state

**Steps.** `/settings?tab=interface`, any width, either mode. Read the
accessibility tree over the accent row, or tab onto the ninth button.

**What happened.** `PROBE_AX_SEL=".refract-accent-swatch"` over the nine
buttons with the drawers open, and the same nine read from the DOM:

| | eight colour swatches | the light/dark toggle |
|---|---|---|
| `aria-pressed` | `false` x7, `true` on the current accent | **absent** |
| `aria-describedby` | `plugin-refract-accent-help` on all eight | **absent** |
| accessible name | the colour | "Toggle light/dark mode" |
| accessible description | the row's help, verbatim | "Switch to light mode", from its `title` |
| visual on-state | `.is-active`, a 2px accent ring | `.refract-light-toggle.is-active`, the sun-gradient fill |
| target band | 44 x 45 | 44 x 45 |

The visual state is real and I measured it as real: my CSSOM sweep of every
selector naming this panel reports `.refract-light-toggle.is-active`
matching in light mode and not matching in dark, at 1440 and at 390. So the
theme paints a pressed state on this button and tells nobody. It is the only
such control in the section: the fourteen dock tiles all carry
`aria-pressed`, the eight customiser segmented buttons all carry it, the two
customiser kind tabs carry `aria-selected`, and the sixteen switches are
native checkboxes.

This is round 3's R7 exactly, on the ninth button of the row R7 was about.
The fix lane's own table names eight swatches and stops there; the button is
built at `refract.js:2971`, in the same `swatches` array, twelve lines below
the eight that were fixed.

**What should happen.** `aria-pressed={lightOn}` and the same
`aria-describedby` the eight neighbours carry, or an explicit note that the
`title` is doing the job instead. Two attributes on one `createElement`.

**Rule.** 6.6 and 10.3's focus-and-naming item, and the same argument the
fix lane accepted for its eight neighbours.

**Fix.** Build, two attributes in `refract.js` near line 2971.

### N2. Lite mode does not turn off four of the frosted backgrounds inside its own panel

**Steps.** Turn Lite mode on (or seed `refract.liteMode=1` so the class is
genuinely held at boot). `/settings?tab=interface`, 1440, dark. Look at the
performer card in the Card customiser preview, two rows below the Lite mode
switch.

**Measured**, every element inside `#refract-settings-section` whose
computed `backdrop-filter` is not `none`:

| run | count | what keeps a blur |
|---|---|---|
| baseline dark | 13 | the section card, both preview cards, the duration pill, the performer popup, two tier labels, the favourite button, the flip tab, and the four performer stat badges |
| `prefers-reduced-transparency: reduce` | 10 | three fewer |
| **lite mode, class held at boot** | **4** | `.stash-perf-rating`, `.stash-perf-age`, `.stash-perf-ocount`, `.stash-perf-scenes`, all `blur(6px)` |

All four have `background-color: rgba(0, 0, 0, 0)`, so the blur is the whole
effect: with lite mode on, four transparent badges on the preview card are
still frosting the image behind them.

**Why.** `15_lite.css:24` strips every blur with
`body.stash-liquid-glass.refract-lite *, ::before, ::after { backdrop-filter:
none !important }`, specificity (0,2,1).
`16_playing_card.css:536` sets `backdrop-filter: var(--glass-blur-xs)
!important` on
`body.stash-liquid-glass.refract-perf-layout-card :is(.performer-card, .refract-ph-card) .stash-perf-stats > *`,
specificity (0,4,1). Two `!important` declarations, so specificity decides
and the card rule wins whatever the load order is. This box is in
playing-card performer mode (`body.refract-perf-layout-card`), which is what
puts the badges on screen.

**What should happen.** Either the lite sheet names these badges, or the
playing-card rule drops its `!important`. The reason it belongs in this
review rather than only in the card lane's is that the switch making the
promise and the element breaking it are eleven rows apart on one screen: the
Lite mode help says "Turn off the frosted backgrounds", and the customiser
preview directly below it is where a user checks what a card setting did.

**Scope.** The rule is theme-wide, so it is every performer card in
playing-card mode, not only this panel's preview. That makes the fix the
card sheet's and the ledger row the theme's, but the measurement is on this
surface and I could not find it recorded anywhere.

**Rule.** P5, degrade in tiers, and 10.3's "readable in lite mode, with no
low-alpha surface left unpinned". Also 7's cascade note, which is the
mechanism.

**Fix.** Build, one selector in `15_lite.css` or one `!important` in
`16_playing_card.css`, and a ledger row either way.

### N3. The band's shared reassurance has one exception, and the exception names no gap

**Steps.** Open Previews, read the four rows of "Lists drawn in one piece".

| row | reassurance | gaps named |
|---|---|---|
| Home page rows | (none; it has its own "every other row stays exactly as it is") | scene and performer rows only |
| Scene list | **"Same toolbar, same filters."** | none |
| Performer list | "Same cards, same toolbar, same filters." | falls back on a card look it cannot draw yet |
| Studio, tag, group, gallery and image lists | "Same cards, same toolbar, same filters." | three, named exactly |

The Scene list row is the only one of the three list rows that does not
promise the same cards, and the only one of the five that neither promises
them nor says what is different. Round 3 reported that all three carried the
full phrase; they did not, and never have: the string has read this way
since `d8ca926`, so this is not a regression, it is a gap round 3 read past.

Either the WebGL scene list draws the same cards, in which case the row
should say so like its two neighbours, or it does not, in which case it
should say what differs, which is exactly what the five-list row does one
line below and what round 2's N3 established as the band's shape.

**What should happen.** One clause, either way. If the answer is that the
scene grid's cards genuinely differ, that is a decision and belongs on the
ledger beside R3's.

**Rule.** 6.21, a control says what it does, and 3.5 rule 3 applied to
words, which is the argument rounds 2 and 3 both made about this band.

**Fix.** Design (copy), one clause.

### N4. The voice slip R8 fixed is still one row above the row it was fixed in

**Steps.** Open the Suggestion Box, read the View-mode minimiser row.

Deployed: "Collapse the row of view-mode buttons into a single icon +
expand chevron. Disable to use Stash's original button group."

Two things, both of them the ones R8 removed from Lite mode:

- **"+" spelled instead of "and"**, which is the only remaining instance in
  the section (I swept the section's text: one match for `\w + \w`, this
  one; the Lite mode row's three are gone).
- **"Disable to use ..."**, an instruction about the control rather than a
  statement of what the two states are. Its four neighbours in the same
  drawer all use the house shape: "Off (default) keeps the tidy toolbar",
  "Off (default) is one flat list, matching Stash's native order".

R8's ruling to polish-3 named three strings and this was not one of them, so
this is not a lane failure; it is a slip the round-3 sweep did not catch
because that sweep was scoped to what round 3 listed. It sits between two
rows that were rewritten, which is what makes it visible.

**Rule.** 6.21: labels and help name what the user controls, not the
implementation; toggles are states.

**Fix.** Design (copy), one string.

### N5. Tabbing through the panel walks into the preview card's own links

**Steps.** `/settings?tab=interface`, cold load, any width. The Card
customiser drawer is open by default (`[true, false, false]` on all five
cold loads). Tab from the accent swatches downward.

**Measured**, tabbable elements inside `#refract-settings-section`
(`a[href], button, input, select, textarea, [tabindex]`, not disabled,
`tabIndex >= 0`, non-zero rect), two loads:

| | value |
|---|---|
| tab stops in the section, customiser open only | **69** and **66** |
| of those, inside `.refract-cc-stage` | **10** on both |
| of those ten, links | **6** on both |
| where they sit in the order | stops **15 to 24**, between "Shuffle" and the slot editor |
| what they point at | `/scenes/121061`, `/studios/640`, `/performers/767`, `/performers/1020` on one load; `/scenes/92015`, `/studios/342`, `/performers/789`, `/performers/870` on the next |

So a keyboard user moving from the accent row to the Previews switches
passes through six links that navigate away from Settings, to whichever
scene, studio and performers the preview happened to roll this load. On a
third run whose card carried a tag chip row the section reached 107 tab
stops, about 45 of them the card's own tag links, so the count is not fixed:
it is whatever the random card has.

Nothing is lost by following one, because every setting is written on the
click that changed it. But the preview exists to show what the settings do,
and its destinations are not part of the panel. The slot editor's three hit
zones ("top: show its controls" and the two corners) are genuine controls
and must stay reachable, so this is not "make the stage inert"; it is the
card's own links.

**What should happen.** Either the preview cards' links are taken out of the
tab order (`tabindex="-1"` on the anchors the preview clones, which does not
touch Stash's own element anywhere else) or the decision to leave a live
card fully navigable inside a settings panel is written down. Round 3 listed
the customiser as not exercised, so this has not been ruled on.

**Rule.** 10.3's keyboard and focus item read for order rather than for
rings, and P6 the other way round: a preview may be reachable, but it should
not be the longest path through the surface.

**Fix.** Build, or a ledger row.

### N6. The customiser's kind tablist is half the ARIA tab pattern

**Steps.** Tab to "Scene card" in the Card customiser, press the arrow keys.

**Measured**, real keys through `Input.dispatchKeyEvent`:

| | value |
|---|---|
| container | `role="tablist"`, `.refract-cc-kind` |
| tabs | two, `role="tab"`, `aria-selected` true and false, correct |
| `aria-controls` on either tab | **absent** |
| `role="tabpanel"` in the section | **0** |
| `tabIndex` | **0 on both**, so no roving tabindex |
| ArrowRight once, focused on the selected tab | focus unchanged, selection unchanged |
| ArrowRight twice | focus unchanged, selection unchanged |
| Enter on the unselected tab | **activates**: `aria-selected` flips and the stage becomes `refract-preview-kind-performer` |
| Space on the unselected tab | **activates**, same |

So the control works from the keyboard by Tab plus Enter or Space, which is
why this is ranked last: nothing is unreachable. What is missing is the half
of the pattern a screen-reader user is told to expect once they hear
"tablist": arrow keys between the tabs, and a panel the tab controls. A
`role="tab"` with no `aria-controls` and no `tabpanel` announces a
relationship that does not resolve.

**What should happen.** Either complete the pattern (roving tabindex, arrow
keys, `aria-controls` pointing at the stage with `role="tabpanel"` on it) or
drop the two roles and let them be the two `aria-pressed` buttons they
behave like, which is what the eight `refract-cc-seg-btn` beside them
already are.

**Rule.** 6.23 for what a tab is, 6.6 and 10.3 for the contract.

**Fix.** Build, or a ruling.

### N7. Two filed numbers are narrower than the control

Neither is visible to a user; both will mislead the next person who reads
the file, which is the 10.3 case round 2 and round 3 both made and the fix
lanes both accepted.

- **The ledger's switch target row still reads "42 to 43 by 25 to 26".**
  Re-hit-tested by `elementFromPoint` walked out from each track's own
  centre, three rows, three widths: **41 x 25** (Studio at 1440, Tag at 1440,
  Studio at 968), 43 x 25 (Lite at 1440), 43 x 26 (Lite and Tag at 968),
  42 x 25 (all three at 390). The drawn `::before` is 41.30 by 24.08px at
  every width. Round 3 measured 41 and asked for "41 to 43 by 25 to 26";
  polish-3 amended the row for the swatches and left the range as it was.
- **`docs/briefs/polish-3/BUILD_LOG.md` section 7 says "the accent row's
  `scrollWidth - clientWidth` is 0 at every width".** True of the `.setting`
  row, which reads 0 at all five. The `.refract-accent-swatches` container
  itself reads **7 at 1440 and 968** and 0 at 807, 600 and 390, because the
  last swatch's 44px band hangs 7px past a 382px row of nine 30px discs.
  Nothing is wrong on screen: the row's `overflow` is `visible`, the band is
  transparent, it lands inside the `.setting`'s own 15px right padding
  (row content edge 1201.4, band edge 1208.4, row padding edge 1216.4), no
  row overflows its own box and the document does not scroll. It is a
  correction to a number, not a defect.

**Fix.** Two edits to two documents.

---

## 4. The ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, checked
on the deployed build.

- **"The settings switch's touch target is 42 to 43 by 25 to 26"**
  (Inherited from Stash). Still true in substance, still one pixel narrow.
  See N7. The round-3 addition separating `.refract-accent-swatch` out is
  correct and I reproduce its numbers: 44 to 45 on both axes for all nine.
- **"The Previews drawer's 2 per cent white fill is inert in light mode"**
  (Inherited from Stash). Still true, measured at 1440 and 390 in both
  modes: `background: rgba(255, 255, 255, 0.02)` identical in light and
  dark, while `border-top-color` does flip, `rgba(255,255,255,0.12)` dark to
  the light sheet's value. The drawer reads as a drawer in both.
- **"Two keyboard divergences on the owned pages, accepted as unstated in
  the UI"** (filed by polish-3). Correct: the panel now says only "The
  rating and edit keys work on these pages too". I did not re-measure the
  divergences; the fixture for them is another lane's.
- **"Reorders glide rather than snap"** (deferred by polish-3). Still on the
  Group plugins row, as the ruling says. Not re-flagged as a finding.
- **"Hover popovers behind a card's counts are absent on every canvas
  grid ... listed in the settings copy and the console."** Still true, and
  the two still agree: the settings copy names three gaps and the console on
  `/studios` names the same three, verbatim, on the run where I turned three
  previews on at once.
- **"Six lanes' dev plugins are live on this Stash"** (found by
  settings-fixes-2). **Reduced but not empty.** The six named there are
  gone, including `refract-studio-dev/dev-seed.js`, which is why
  `refract.ownStudioPage` is now unset on a cold load. Two remain from the
  scene lane: `refract-scenefix3-dev` and `aaa-refract-scenefix3-dev-css`.
  Neither styles this panel (no match for `refract-settings-section`,
  `plugin-refract-`, `.refract-setting-` or `.refract-accent-` in either),
  and neither writes a settings key (`setItem` and `configureUISetting`
  appear zero times in `refract-scene.js`; it only reads
  `refract.ownScenePage`). `refract-cards` is also installed, which is the
  known card-conflict plugin. The overseer should still clear all of them at
  release.

New rows this review would add:

- **Lite mode does not strip `backdrop-filter` from the four performer stat
  badges in playing-card mode** (N2), because `16_playing_card.css:536` is
  `!important` at (0,4,1) against `15_lite.css:24`'s `!important` at (0,2,1).
  Theme-wide, measured on this surface because the customiser preview shows
  a real performer card.
- **The accent row's ninth button, the light/dark toggle, was outside the
  R7 fix** (N1). If leaving it without `aria-pressed` is deliberate, the
  exemption should be dated the way the accent row's hand-built exemption
  was.
- **The Card customiser preview's cards keep their own links in the tab
  order** (N5): 10 tab stops inside the stage, 6 of them links out of
  Settings, on a drawer that is open by default.
- **The customiser kind tabs are a tablist with no `aria-controls`, no
  `tabpanel` and no arrow keys** (N6). Tab plus Enter or Space works.

---

## 5. What passed, so the fix lane does not re-verify it

- **Structure, five cold loads, identical every time**: 20 `.setting` rows,
  3 `<details>` open state `[true, false, false]`, 17 inputs of which 16 are
  switches and 2 of those disabled, 17 of 17 carrying `aria-describedby`,
  bands "Pages Refract draws itself" and "Lists drawn in one piece", one
  `#refract-settings-section` and one host on every load, the same 20 row headings in the same
  order, zero rows overflowing, `documentElement`
  horizontal overflow 0, zero errors, one swallowed write (stash-tv). The
  only value that moves between loads is the section's text length, because
  the preview rolls a different scene and performer each time.
- **The toggle battery, all sixteen rows, on then off, across two seeds and
  two modes.** Fourteen flip, write their own key at "1" then "0", and fire
  exactly one swallowed `configureUISetting` each: 28 plus the stash-tv one
  in each battery, zero reaching the server, zero errors, and **every one of
  the sixteen checkboxes ends where it started**. The two inert rows flip
  nothing, write nothing and fire nothing under a synthetic `.click()` and
  under a real pointer press on the track.
- **The write body, read in full.** 1,894 characters, 62 `refract.*` keys,
  and none of `refract.previewsOpen`, `refract.suggestionsOpen`,
  `refract.customiserOpen` or `refract.pcHideRating` in it. `refract.accent`
  is in it, which is what makes R1's new sentence true.
- **Immediate effect where the copy claims it, and no body class where it
  does not.** Body class flips in the same tick with no reload for Lite mode
  (`refract-lite`), Scene metadata (`refract-hide-scene-meta`), Studio
  banner (`refract-studio-banner`), Active-filter chips
  (`refract-show-filter-tags`) and Hide the player's centre controls
  (`refract-hide-center-controls`). View-mode minimiser and Group plugins by
  enabled state write their key and carry no class, which matches their
  copy. Accent applies instantly on click and on Space and on Enter.
- **Previews take effect on the next navigation.** Performer page, entity
  grids and Home page rows turned on together in one session, then a real
  link click to `/studios`: 1 canvas, 0 DOM cards,
  `[refract-entitygrids] studio: drawing the WebGL grid` and the three-gap
  console line matching the settings copy, zero errors. `history.back()`
  returns the panel with 20 rows, all three drawers open, all three switches
  still on, zero rows overflowing and zero document overflow.
- **Resize, both directions.** 1440 / 968 / 807 / 600 / 390, dark resizing
  up from 390 and light resizing down from 1600, drawers open, ten cells: 20
  rows, 0 rows overflowing their own box, `documentElement.scrollWidth -
  clientWidth` 0, and zero console errors in every cell. One track offset per
  width per side, all sixteen switches agreeing.
- **Keyboard.** `:focus-visible` is `outline: <accent> solid 2px` at offset
  2 on every live switch and on the swatches, and the accent-following ring
  is P2 working rather than a bug. The two disabled inputs cannot be
  focused. Space toggles a focused switch and writes its key; Enter does not,
  which is native checkbox behaviour and matches every other Stash setting.
  Space and Enter both activate a focused accent swatch and a focused
  customiser tab.
- **`prefers-reduced-motion: reduce` and `prefers-reduced-transparency:
  reduce`, emulated together.** `document.getAnimations()` goes to 0, the
  switch track's transition goes to `none`, the count of blurred elements in
  the section goes 13 to 10, and every other measured value on the drawer,
  its summary, the band, the inert track and the row geometry is identical
  to the unemulated run. 20 rows, 0 overflow, 0 errors.
- **Lite mode with the class genuinely held at boot**: 20 rows, 0 rows
  overflowing, 0 document overflow, 0 errors, `getAnimations()` 0, and every
  measured value identical to the baseline except the blur count, which is
  N2.
- **The type ladder is now six pairs, all on the scale.** Excluding the
  preview cards: 11.2/400 (25), 17.5/600 (19), 14/600 (3), 10.08/600 (2),
  10.08/400 (2), 11.2/600 (1). Round 3 measured eight pairs including a
  single off-scale 9.8px, which was Bootstrap's `code` inside the Custom
  logo help; R8's rewrite removed that element, so the surface is now inside
  3.5 rule 2 with nothing to note. The band eyebrow is the 6.13 recipe
  exactly: 10.08px, 600, 0.8064px tracking, uppercase, `--text-muted`.
- **The card preview's failure state.** With every preview query rejected,
  the panel renders its mocks ("Example Scene", "Jane Example"), 20 rows,
  zero errors, zero overflow, and no `refract-card-preview-real` node. 6.22's
  "failed is not permanent" is met by Shuffle, which re-rolls.
- **Voice.** Zero emoji, zero em dashes, zero occurrences of "backdrop",
  "GPU", "janky", "MIME", "data:image", "CSS", "DOM", "WebGL", "canvas" or
  "React" in the section's rendered text. British spellings throughout
  ("colour", "customiser", "favourite", "centre"). Sentence case on all 23
  headings. The remaining slips are N3 and N4.
- **ARIA state on everything else that has a visible state.** All 14 dock
  tiles carry `aria-pressed` matching `.is-active`; all 8 customiser
  segmented buttons do; the 6 scene presets do; "Plain card" does and
  "Shuffle" correctly does not, because it is an action.
- **Nothing reached the server.** 52 `refract.*` keys before the first run
  and after the last, no `own*`, no `webgl*`, no `*Open`, no `pcHideRating`,
  accent still `purple`, light mode still `0`.

---

## 6. What I could not exercise, and why

- **The light/dark toggle under a real key press.** `stamped.sh` asserts the
  mode the run asked for and retries when it disagrees, so a run that
  presses Space on this button ends in the other mode and is discarded as
  `__wrongmode` three times. Its attributes, its band (44 x 45 at all three
  widths) and its two `.is-active` states are measured; the activation is
  not. Testing it needs either a run that asks for the mode it will end in,
  which the runner cannot express, or a private copy, which the brief
  forbids.
- **The two inert previews' actual surfaces.** No Stash exists on which the
  tag or group page override point is present, so nothing about those two
  pages was measured. Only the switch's inertness was, and the console still
  says where the point comes from: "GroupPage not patchable on this Stash ...
  The override point arrives upstream in 3050d900 (PR 6967)".
- **The `rating-keybinds` divergences on the user's own Stash.** The R5 fix
  is verified as copy and as a ledger row, not by pressing `e` on an owned
  page; that lane built a fixture at `:9996` for the reason the brief gives.
- **The eight accent presets and the seven light presets.** Every contrast
  number here is the purple preset, which is what this box is set to. The
  figures are neutral ink over a neutral ground and do not move with the
  accent, but I did not sweep the presets. I did confirm the focus ring
  follows the accent rather than being hard-coded, which is the P2 question.
- **A real touch device.** The 41 to 43 by 25 to 26 and the 44 x 44 to 45
  are hit tests in a headless Chrome at DPR 1, not a finger.
- **The customiser's looks presets, slot editor and back-of-card flip.**
  Round 3 listed these as unexercised and I went one level further: its
  rows, its tab order, its ARIA state, its tablist keyboard contract and its
  failure fallback are measured here, and its preview did not throw on any
  of the twenty-eight loads. The presets' actual effect on a card, and the
  slot editor's drag, were not walked; they are not new in this release.
- **A full page reload in one session.** `location.reload()` kills the CDP
  target mid-run, so "reload" here means a fresh cold load through the
  probe, five of them, plus four seeded boot reads. A client-side navigation
  away and back was exercised with real link clicks and `history.back()`.

---

## 7. Environment notes, not this surface's

- Every settings-only run in this report ended with zero uncaught errors,
  including the three that routed to `/studios` and `/performers`. The two
  scene-route throws from `stashUserscriptLibrary` and the `ScenePlayer`
  null `querySelector` the ledger records did not appear on any run here.
- The one swallowed write on every load is stash-tv's `ConfigurePlugin`, as
  the ledger says. Three switches flipped within a second of each other
  coalesce into one write rather than three, which is the sync debounce
  working and is not the per-switch count the battery measures.
- Two dev plugins and `refract-cards` are still installed on this Stash.
  See the ledger section above.
