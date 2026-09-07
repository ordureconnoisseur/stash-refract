# Owned performer page: the fourth round of fixes

The lane that answers `docs/briefs/review4-performer/REVIEW.md` N3, the
Escape item from its ledger notes, and the ledger row for N2, plus one
item relayed from `docs/briefs/review4-studio/REVIEW.md` N1 (the first
tab stop in a confirmation dialog).

Worktree `Projects\stash-refract-perffix4`, branch `performer-fixes-4`,
off `entity-pages` at 0aa5c5c. N1 of the performer review is a theme CSS
selector and belongs to the polish-4 lane; nothing here touches `css/`.

---

## The rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 on :9999, read through the auth proxy on :9998, the user's REAL database |
| Probe port | 9250, own copies of `probe.js` and `stamped.sh` with 9223 changed to 9250 and nothing else, plus a copy of `tools/measure/entity/` for `pre-light.js` |
| `PROBE_LANE` | `performer-fixes-4` |
| Theme build fingerprint | `c594d0baaf09` on every run in this log, so the theme's own files never changed under a measurement |
| Prescripts | `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, then exactly one seed (`pre-own-on` or `pre-own-off`, locked on `Storage.prototype`), then `pre-solo` |
| Dev plugin | `refract-perffix4-dev` (JS only) |
| Theme deploy dir | never written |

**One dev plugin, not two.** The theme already ships this bundle, and its
deployed `pages/dist/refract-pages.js` hashes `fc8bbc242811` with carriage
returns stripped, which is byte for byte the dist committed at this
branch's base. So the JS dev plugin needs an id that sorts after
`refract` (Stash serves plugin scripts in descending id order, so
`refract-perffix4-dev` loads first and its `patch.instead` is `fns[0]`,
which wins a first-registered-wins chain) and `pre-solo.js`, copied from
the performer-fixes-3 lane, drops every later `PerformerPage`
registration so `next` is Stash's own component rather than the theme's
older copy of this bundle. Every run in this log reported
`dropped: 1`. **No CSS dev plugin, because this lane changes no CSS**:
`pages/dist/refract-pages.css` hashes `0bdb1f70b8e5` before and after,
which is also what the theme has deployed.

**Real input.** Every click is a real `Input.dispatchMouseEvent` press
and release through the shared probe's `PROBE_ACTIONS` `clickSel` step,
which resolves the element in the page and lets the browser's own hit
testing decide what was hit. Every keypress is `PROBE_KEYS`
(`Input.dispatchKeyEvent`). No private probe step was written.

**Nothing was written.** Every run carried `pre-guard.js`. The only
swallowed operation on a run that touched no control is stash-tv's
`ConfigurePlugin`, which the ledger already records. Two runs on the
base build fired `PerformerDestroy {"id":"257"}`, which is the defect
below being reproduced; the guard refused it and
`findPerformer(id:257)` still reads `August Ames` with
`updated_at 2026-08-14T18:12:32+01:00`. After the whole matrix,
`{ configuration { ui } }` on :9998 holds 52 `refract` keys and not one
`own*` or `webgl*` among them.

---

## N3. The read-out dropped the imperial weight

**Commit `58e75fd`.** `pages/src/performer/format.ts`,
`pages/src/performer/Readout.tsx`.

### What was wrong

The tile said `WEIGHT 52 kg` where the theme's own page says
`WEIGHT 52 kg (115 lb)`, so turning the owned page on removed a fact.

The note in `format.ts` justified dropping both imperial units by citing
the theme's rule that hides them. The rule is real and it covers the
HEIGHT only: `css/` has exactly one `height-imperial` rule
(`08_misc_mid.css:8179`) and nothing anywhere for `weight-imperial`.

Measured on the branch base, 257 at 1600 dark, switch OFF, on the row
Stash renders:

| | value |
|---|---|
| `.weight-metric` text | `52 kg` |
| `.weight-imperial` text | `115 lb` |
| its `::before` / `::after` | `" ("` / `")"` (Stash's own `styles.scss`) |
| its computed opacity | `0.65` |
| its font size | `12.88px`, the same as the metric half |
| `.height-imperial` display | `none` |

So the theme's page paints `52 kg (115 lb)`: a muted parenthetical, not
a second value. `innerText` does not include generated content, which is
why the review's own table read `52 kg115 lb` and why the ruling quoted
it as two units side by side. What a reader sees is the bracketed form,
and that is what the tile now matches.

### What was built

`weightImperial()` in `format.ts`, using Stash's own constant and
rounding (`ui/v2.5/src/utils/units.ts`: `Math.round(kg * 2.20462262185)`)
so the two pages cannot disagree by a pound, and the tile draws it in the
existing `.refract-pr-tile-tail` span, which is the same muted
parenthetical the age tile already gives the birthdate. No new CSS: the
class and its rule already shipped.

Height is unchanged and still drops its imperial half, because the theme
hides that one. The note in `format.ts` now says which field the rule
covers and what was measured.

### Before and after

Rendered text with generated content restored, on the two performers and
both modes, at 1600:

| | before, owned | after, owned | theme's page |
|---|---|---|---|
| 257 dark | `Weight 52 kg` | **`Weight 52 kg (115 lb)`** | `Weight 52 kg (115 lb)` |
| 257 light | `Weight 52 kg` | **`Weight 52 kg (115 lb)`** | `Weight 52 kg (115 lb)` |
| 201 dark | `Weight 58 kg` | **`Weight 58 kg (128 lb)`** | `Weight 58 kg (128 lb)` |
| 201 light | `Weight 58 kg` | **`Weight 58 kg (128 lb)`** | `Weight 58 kg (128 lb)` |
| 257 height, all four | `Height 167 cm` | `Height 167 cm` | `Height 167 cm` |

And what it cost:

| | before | after |
|---|---|---|
| tile box | `[878.5, 316.7, 225, 49.1]` | **identical** |
| value clipped | false | **false** |
| tiles on 257 / 201 | 14 / 13 | 14 / 13 |
| nodes under `#performer-page`, 257 / 201 | 4,027 / 4,549 | 4,028 / 4,550 (the tail span) |
| horizontal overflow | none | none |
| uncaught errors | 0 | 0 |
| tail contrast, dark | n/a | **6.18:1** |
| tail contrast, light | n/a | **6.61:1** |

The tail is `rgba(255,255,255,0.55)` in dark and `rgba(0,0,0,0.65)` in
light, both `--text-muted`, at `14px`, which is the tile value's own
size. The theme's page reaches 7.1:1 dark and 4.96:1 light on its
imperial half; both surfaces are above 4.5:1 and this one is above the
theme's in light.

### Widths, the sweep and the sparse case

257, dark, the tile measured at each width from a fresh document:

| width | painted | tail contrast | box | clipped | overflow | errors |
|---|---|---|---|---|---|---|
| 1600 | `Weight 52 kg (115 lb)` | 6.18:1 | `[878.5, 316.7, 225, 49.1]` | no | none | 0 |
| 1440 | `Weight 52 kg (115 lb)` | 6.18:1 | `[814.5, 316.7, 193, 49.1]` | no | none | 0 |
| 968 | `Weight 52 kg (115 lb)` | 6.18:1 | `[509.8, 443.1, 205.8, 49.1]` | no | none | 0 |
| 807 | `Weight 52 kg (115 lb)` | 6.18:1 | `[512.8, 580.3, 248.8, 49.1]` | no | none | 0 |
| 600 | `Weight 52 kg (115 lb)` | 6.18:1 | `[300.5, 880, 254, 49.1]` | no | none | 0 |
| 390 | `Weight 52 kg (115 lb)` | 6.18:1 | `[195.5, 977.4, 149, 49.1]` | no | none | 0 |

The narrowest tile the layout draws is 149px and the string still fits: the
value's own `text-overflow: ellipsis` never fires at any width. A
`PROBE_RESIZE` sweep through 1440, 968, 807, 600, 390 and back up lands on
`[878.5, 316.7, 225, 49.1]`, the same box it started from, with no
overflow and no errors at any of the ten steps.

**The sparse case.** 775 has no weight and no read-out plate at all: 0
tiles, one band, 269 nodes, no overflow, zero errors, which are the
review's own numbers for that performer. The tile is built only where
there is a value, so a performer without one is untouched.

Shots: `shots/after-257-weight-dark.png` (the owned tile) and
`shots/theme-257-weight-dark.png` (the theme's row at the same width and
mode), which read the same.

---

## The Escape item from the review's ledger notes

**Commit `2459d91`.** `pages/src/performer/PerformerRoute.tsx`.

### What was wrong

The More actions door hands the whole page to Stash so Merge, Submit
draft and Set image stay reachable. It opens no form, so nothing about
it says "finished": the only ways back were the text control the door
leaves behind and the next navigation. The tag and group pages have
returned on Escape since they shipped, and `useEscapeToReturn` already
sat in `pages/src/useHandBack.ts`, the file all three share, unused by
this page.

Base build, 257 at 1600 dark, a real pointer click on More actions and
a real Escape:

| | base |
|---|---|
| at rest | owned true, band 1, no return control |
| after the click | owned false, band 0, return control 1, one `.detail-header` |
| after Escape | **owned false, band 0, return control still 1** |

### What was built

One call: `useEscapeToReturn(mode === "stash", takeBack)`. The mode gate
means the Edit door never reaches it, and the hook itself stands aside
for Stash's edit form, an open modal or dropdown, and any field being
typed in.

### Before and after

| after Escape | base | shipped |
|---|---|---|
| More actions, then Escape | owned **false**, band 0, return control still up | **owned true**, band 1, return control gone, no `.detail-header`, `#perf-rating-trigger` back |
| Edit, then Escape | form open, 46 inputs | **form open, 46 inputs**, unchanged |

The page it returns to is the page it left, region by region. 257 at
1600 dark, a fresh load against the same load after a real More actions
and a real Escape:

| | fresh | after the round trip |
|---|---|---|
| nodes under `#performer-page` | 4,028 | **4,028** |
| nodes in the band | 414 | **414** |
| nodes in the tab content | 3,600 | **3,600** |
| tab bar | 8 | 8 |
| scene cards | 40 | 40 |
| tiles | 14 | 14 |
| Ascension badge / performerSource wrap | 1 / 1 | 1 / 1 |
| `#perf-rating-trigger` | 1 | **1** |
| host / stage / bands | 1 / 1 / 1 | 1 / 1 / 1 |
| body children | 13 | 13 |
| uncaught errors | 0 | 0 |

---

## The confirmation dialogs (relayed from review4-studio N1)

**Commit `9c6a8d1`.** `pages/src/confirmFocus.ts` (new),
`pages/src/plugin-api.ts`, `pages/src/performer/ActionBar.tsx`.

### What was wrong, in two halves

**The first tab stop was the destructive one.** Stash's `AlertModal`
renders its footer confirm first (`<Button variant=danger>` then
`<Button variant=secondary>`), and react-bootstrap gives the initial
focus to the modal `div` itself, above both buttons. So the first tab
stop inside the dialog is the half that cannot be undone. Base build,
257 at 1600 dark, a real click on Delete and then real Tab and Enter:
`PerformerDestroy {"id":"257"}` went on the wire, the guard refused it,
and the route pushed to `/performers`. The performer still reads
`updated_at 2026-08-14T18:12:32+01:00`.

**Auto tag had no confirmation at all.** Stash shows
`AutoTagConfirmDialog` unless `ui.disableAutoTagWarning` is set, and it
is not set on this instance (`{ configuration { ui } }` answers null).
The owned studio and tag pages have carried Stash's own three lines of
warning since they shipped, with the reason written out in
`pages-studio/src/studio/ActionBar.tsx`; the performer page fired the
mutation straight off the click and labelled the button `Auto tag`
without the ellipsis that says a dialog is coming.

### What Stash's own page does, measured

Switch off, 257 at 1600 dark, real clicks and real keys:

| | Stash's Delete dialog | Stash's Auto tag dialog |
|---|---|---|
| component | `AlertModal`'s markup (`DetailsEditNavbar`'s own `Modal`) | `ModalComponent` |
| footer order | `Delete` (danger), `Cancel` (secondary) | **`Cancel` (primary), `Confirm` (danger)** |
| focus on open | the modal `div` | the modal `div` |
| Tab then Enter | **deletes**, and the app ends on `/` | **dismisses**, zero mutations |
| Escape | **does not close it** | (Stash's `keyboard={false}`) |

So the owned page's Delete was at parity with Stash's own and both were
wrong; Auto tag is where Stash chose the safer dialog and this page had
no dialog at all.

### What was built

`useCancelFocus(open)` in a file of its own, so the other four owned
pages can copy it the way they copied `useHandBack.ts`. When a
confirmation opens it puts the focus on the last button in the modal's
footer, which is Cancel in every `AlertModal`. It retries every 50 ms
for up to 1.5 s and stops the moment the focus sticks, because
react-bootstrap focuses the dialog itself as the modal transitions in
and a single call on the opening render is overwritten a frame later,
which reads exactly like a call that never happened.

Reordering the footer is the other answer the review offered and it is
not available here: `AlertModal` owns that markup, and `ModalComponent`,
the Cancel-first one, is not in `PluginApi.components` on v0.31.1
(measured: the registry publishes `AlertModal`, `SettingModal` and
`ModalSetting`, and nothing else that is a modal). Taking the confirm
button out of the tab sequence with `tabindex="-1"` would put it beyond
the keyboard entirely, which trades one P6 failure for a worse one.

The Auto tag confirmation is the studio page's block, copied: Stash's
three message ids through `PluginApi.libraries.Intl`, Stash's own
English as the fallback, Stash's own `AlertModal`, and the ellipsis back
on the label. The Escape handler that already closed the Delete dialog
now covers both.

### Before and after, owned page

257 at 1600 dark, a real click to open and real keys after it:

| | Delete before | Delete after | Auto tag before | Auto tag after |
|---|---|---|---|---|
| a dialog opens at all | yes | yes | **no** | **yes** |
| footer | `Delete`, `Cancel` | `Delete`, `Cancel` | n/a | `Confirm`, `Cancel` |
| focus on open | the modal `div` | **`BUTTON.btn.btn-secondary "Cancel"`** | n/a | **`BUTTON.btn.btn-secondary "Cancel"`** |
| Tab then Enter | **`PerformerDestroy` on the wire, route to `/performers`** | **dialog open, zero mutations** | the mutation ran on the click | **dialog open, zero mutations** |
| Tab, Tab, Enter | (not measured) | **dialog open, zero mutations** | n/a | **dialog open, zero mutations** |
| Enter alone | (not measured) | **closes, zero mutations, focus back on the button that opened it** | n/a | **closes, zero mutations, focus back** |
| Escape | closes | **closes, zero mutations, focus back** | n/a | **closes, zero mutations, focus back** |
| uncaught errors | 0 | 0 | 0 | 0 |

The one thing the relayed brief asked to prove that this does NOT do is
"Tab then Enter closes the dialog". With Cancel already holding the
focus there is nothing for the Tab to reach: it walks past the last
button and out of the dialog, and the Enter after it does nothing at
all. **Enter alone** closes it, and so does Escape. That is stricter
than the behaviour asked for rather than looser, because the destructive
button is off the Enter path entirely instead of one stop further along
it, and it is what the studio review's own Fix line prescribed. The
numbers for all four key sequences are in the table.

---

## N2. The ledger row, not a build

**Not a code change.** `docs/briefs/owned-pages/LEDGER.md`, the hand-back
row.

During a hand-over Stash's own header carries no Advanced Rating button,
where the theme's page has one. Reproduced here on 257 at 1600 dark on
the shipped build: `#perf-rating-trigger` is 0 for the length of both
doors, and 1 again the moment the page comes back.

The cause is the standby stage doing exactly what it was built to do.
The band leaves the document with the plugin's node inside it, and
Stash's own header renders a fresh `.quality-group` that Advanced Rating
never re-polls, because `onLocationChange` compares
`window.location.pathname` against its own `lastPath` and a hand-over
changes neither. The alternative, `display: none`, was built and
measured by the performer-fixes-3 lane and costs Stash's header three
controls for the same length of time instead of one (the rank badge,
the record pill and both performerSource image buttons), so the trade is
the right way round.

Accepted for 1.25.0 and written into the ledger's hand-back row, where
it belongs: the cure is to leave the injected node on Stash's group on
the way out, all five owned pages will want one contract for it, and the
row already says the shared standby module is where that contract goes.
Fixing it in this page alone would give five pages five answers.

---

## What else was checked

**Five cold loads, 257 at 1600 dark.** Identical to the node, five times
out of five: 4,028 under `#performer-page`, 414 in the band, 3,600 in
the tab content, 8 tab links, 40 scene cards, 14 tiles, one Ascension
badge, one performerSource wrap, one `#perf-rating-trigger`, one host,
one stage, one band, 13 body children, zero errors.

**Five More actions then Escape round trips, 257 at 1600 dark**, each a
real pointer click and a real Escape from a fresh document. Every one
hands over to `owned: false`, band 0, one return control, one
`.detail-header`, no edit form, and comes back to the exact reading of a
cold load above, five times out of five, zero errors.

**The theme's own page is untouched.** With the switch off the bundle
renders nothing: `mounted` is false, and the only file this lane changed
that a switch-off page can reach is `plugin-api.ts`, which gained one
unused helper. Switch-off readings on 257 are the review's own: 4,034
nodes, `Weight 52 kg (115 lb)`, `Height 167 cm`, zero errors.

**No CSS moved.** `pages/dist/refract-pages.css` hashes `0bdb1f70b8e5`
before and after with carriage returns stripped, which is what the theme
has deployed.

---

## What this lane did not do

- **N1 of the performer review** is a theme CSS selector scoped to
  `.refract-ph` that does not follow the owned band, and it belongs to
  the polish-4 lane. Nothing here touches `css/`.
- **N2** is accepted rather than built, for the reason above: the cure
  belongs in the shared standby module, and five pages want one contract.
- **A shared confirmation module.** `useCancelFocus` is written as its
  own file so the scene, studio, tag and group pages can take it, but
  taking it is their lanes' work and the ledger already carries the row
  asking for one module to hold this dialog.
- **A Stash without the plugins.** Every measurement is against the
  user's live set. Nothing in these three fixes is plugin-conditional:
  the weight tile is the page's own markup, Escape is the page's own
  key, and the dialogs are Stash's own component.
- **A real delete, auto tag or save.** The guard refuses every mutation,
  so those were confirmed to fire exactly one swallowed operation or
  none, never to complete.
- **A real touch device**, and **the seven accents this instance is not
  on**. Light mode was measured genuinely on, through
  `entity/pre-light.js`.

---

## What the template got wrong for this page

- **`innerText` is not what a reader sees, and this finding turned on
  the difference.** Stash wraps the imperial half of a height or weight
  in `::before " ("` and `::after ")"`, and generated content is absent
  from `innerText`, so the review's table read `52 kg115 lb` and the
  ruling quoted it as two bare units. The tile had to match the painted
  string, not the extracted one. Any comparison of two surfaces' text
  should walk the tree and put the pseudo-content back; `e-w2.js` in this
  lane's scratch has the walker.
- **A route assertion can be the measurement.** `PROBE_EXPECT_PATH`
  exists to refuse a foreign window, and on the switch-off Delete run it
  was the thing that proved the defect: three attempts in a row reported
  `__wrongpath: wanted /performers, got /`, which is Stash's own page
  deleting the performer on Tab then Enter and navigating away. A run
  that "fails" on the route is worth reading before it is retried.
- **A killed background probe leaves its Chrome holding the port.**
  Stopping a lane's own background task does not stop the browser
  `probe.js` launched, and the next run then hangs on port 9250 with no
  output. The safe filter is the command line
  (`*remote-debugging-port=9250*`) checked against the creation time of
  the run you killed, never the profile path, which every lane shares
  the shape of.
