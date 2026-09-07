# Studio page fixes, round 4: build log

The lane that answers `docs/briefs/review4-studio/REVIEW.md` (reviewer
branch `review4-studio`, merged into `entity-pages` at 6d045b7).
Worktree `Projects\stash-refract-studiofix4`, branch `studio-fixes-4`,
off `entity-pages` at 6d045b7. Two things to build (N1 and the ledger's
outstanding reduced-transparency row for this band) and four to write
down (N2, N3, N4 and the rig row for `PROBE_CLICKS`).

## Commits

| Item | Commit | Files |
|---|---|---|
| N1, the confirmation's first stop | `e0a32d6` | `pages-studio/src/confirmFocus.ts` (new), `pages-studio/src/studio/ActionBar.tsx`, dist js |
| Reduced transparency at 0.35 | `8b9470d` | `pages-studio/src/styles/responsive.css`, dist css |
| The ledger and this log | see the end of the file | `docs/briefs/owned-pages/LEDGER.md`, this log, shots |

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both
exited 0 before every commit, `tsc --noEmit` was clean in
`pages-studio/` on every build (it is the first half of `npm run build`),
and CSS brace balance was checked on every stylesheet touched.
`refract.js` is untouched by this lane and still matches the deployed
copy with `\r` stripped from both sides, as do `css/08_misc_mid.css`,
`css/14_light.css`, `css/18_entity_pages.css` and `pages/dist/*`.

**Both dev plugins are removed** and both servers reloaded; see the last
section. The theme's own deploy directory was never written from this
lane and `DEPLOYED_FROM.txt` is unchanged.

## Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998`, REAL database, `StudioDetailsPanel` door |
| Stash B | the throwaway develop build at `http://localhost:9992` (`studio-lane/fixture`), disposable database, `StudioPage` door, its own plugins path |
| Theme build beside the bundle | `C:\Users\ethork\.stash\plugins\refract\`, harness fingerprint `c594d0baaf09` on A and `2caa4ac1bd49` on B, `DEPLOYED_FROM.txt` ending `FULL TREE 5ce3b53 entity-pages (overseer, v1.25.0 candidate after fix round 3) 2026-09-07 06:42`. Never written from this lane |
| Baseline check | before any edit, `refract.js`, `pages-studio/dist/*`, `pages/dist/*`, `css/08_misc_mid.css`, `css/14_light.css` and `css/18_entity_pages.css` in this worktree were identical to the deployed copies with `\r` stripped from both sides, and B's copy of each was identical to A's. Every "before" number is this tree's own state |
| Bundle measured | this lane's two dev plugins, `refract-studiofix4-dev` (script) and `aaa-a-refract-studiofix4-dev-css` (stylesheet), installed on BOTH servers. No `dev-seed.js`: the flag is seeded per run by a prescript and nowhere else |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9249, plus `tools/measure/entity/`. `PROBE_LANE=studio-fixes-4`. Nothing else changed in either file, and nothing was added to them: `PROBE_CLICKS` is now in the shared copy and this lane used it and `PROBE_ACTIONS`' `clickSel` as they ship |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-fullops.js` (dialog runs only), `pre-clear.js`, one seed (`pre-ownStudioPage-on.js` or `-off.js`), then `pre-onepatch.js` on the switch-on runs |
| Studios used | A: 464 Brazzers, and 49, 50, 347, 1839 for the sparse sweep. B: 47 One By Day, 30, 46 |

**Nothing was written to either database.** The write guard was on for
every run on both servers, and its regex already carries
`metadataAutoTag` and `studioDestroy`. Across the whole lane it
swallowed one `ConfigurePlugin` from stash-tv per load on A, one
`configureUISetting` per load on B (the seeded key being pushed and
refused), and exactly the mutations the clicks and keys below asked for.
`pre-onepatch.js` reported **2 dropped** and
`["StudioPage", "StudioDetailsPanel"]` registered on every switch-on
run, so the component on screen was this lane's build and `next` was
Stash's own component.

**Neither server holds a preview key after the lane.** See the last
section for the readout.

### One rig finding, and it cost an hour

**A CSS dev plugin can be shadowed by ANOTHER LANE's CSS dev plugin, and
the symptom is a rule that looks deployed and is not.** The two-dev-
plugin recipe says a stylesheet half needs an id that sorts BEFORE
`refract`, so it loads last and wins ties. That is true against the
theme and not sufficient against a sibling: the scene lane's
`aaa-refract-scenefix3-dev-css` ships **the whole tail of the theme's
CSS list**, `refract-studio.css` included, and `aaa-refract-scenefix3`
sorts below `aaa-refract-studiofix4`, so it loaded after this lane's
copy and put the theme's `opacity: 0.12` back. The measurement said
0.12 with a correct 0.35 on disk, which is exactly the failure mode
DESIGN_SYSTEM 10.3's last-but-two line describes.

The tell, and the general recipe for it: walk `document.styleSheets`,
find every rule for the selector in question, and print the sheet's
href beside its `cssText`. That named the offender in one run. The cure
was to rename this lane's stylesheet plugin to
`aaa-a-refract-studiofix4-dev-css`, which sorts below the scene lane's
and so loads last. Re-measured after the rename: the theme at 0.12, the
scene lane's copy at 0.12, this lane's at 0.35 and last. **For the
template**: an id that sorts before `refract` is the FLOOR, not the
answer; check the other lanes' CSS plugins before trusting a tie.

---

## N1. The confirmation's first tab stop was the irreversible half

`pages-studio/src/confirmFocus.ts` (new), `pages-studio/src/studio/ActionBar.tsx`.

### What was wrong, reproduced before anything was changed

Stash's `AlertModal` renders its footer `Confirm` then `Cancel`, and
react-bootstrap gives the initial focus to the modal `div`
(`tabindex="-1"`), so sequential navigation starts above both buttons
and the first stop inside the dialog is the danger one. Measured on
`/studios/464` at 1600x1000 dark, a real pointer through
`PROBE_ACTIONS`' `clickSel` and real keys through `PROBE_KEYS`, guard
on, `patchDropped: 2`:

| leg | owned page, before | Stash's own Auto tag dialog (switch off) |
|---|---|---|
| dialog component | `AlertModal` | `ModalComponent` |
| footer, DOM order and x | `Confirm` 873, `Cancel` 961 | `Cancel` 873, `Confirm` 954 |
| focus on open | the modal `div`, `tabindex="-1"` | the same |
| after one Tab | **`BUTTON.btn.btn-danger "Confirm"`** | `BUTTON.ml-2.btn.btn-primary "Cancel"` |
| after Tab then Enter | modal 0, and **`MetadataAutoTag {"input":{"studios":["464"]}}` on the wire** | modal 0, **zero mutations**, focus back on the Auto tag button |

The Delete dialog was worse, because it also navigates:

| leg | owned Delete, before |
|---|---|
| footer, DOM order and x | `Delete` 883, `Cancel` 961 |
| after one Tab | **`BUTTON.btn.btn-danger "Delete"`** |
| after Tab then Enter | modal 0, **`StudioDestroy {"id":"464"}` on the wire**, and the route at `/studios` instead of `/studios/464/scenes` |

Both mutations were caught by the guard; nothing reached the database.
The review reported the Auto tag half; the Delete half is this lane's
own reading, and it is the reason the ruling covers both dialogs.

### The fix, and the one that was built first and thrown away

`pages-studio/src/confirmFocus.ts` is `pages/src/confirmFocus.ts` from
`entity-pages` at `deb2191`, **copied byte for byte** (`diff` is empty).
`useCancelFocus(open)` finds the topmost `.modal.show`, takes the LAST
button in its footer, focuses it, and retries every 50ms for up to 30
tries, because react-bootstrap focuses the dialog itself during the
enter transition and a single call on the opening render is overwritten
a frame later. `ActionBar` calls it once per dialog.

**What was built first was a footer reorder, and half of it does not
work.** The first attempt gave the cancel button a positive `tabindex`
and the two buttons a flex `order`, on the theory that a positive
tabindex is visited before `tabindex="0"`. The flex half worked exactly:
the row went to `Cancel` 873, `Confirm` 954, which is
`ModalComponent`'s own layout on the same page to the pixel. The
tabindex half changed nothing: with focus on the modal `div`, Chrome
walks that element's descendants in DOM order and took `Confirm`
(`tabIndex: 2`) over `Cancel` (`tabIndex: 1`). A hand-written
two-button tab cycle on the modal's `keydown` did then deliver Tab to
Cancel and Tab Tab to Confirm, and it was thrown away in favour of the
performer page's module on the overseer's ruling, which is the right
call: one contract across the owned pages beats a better one on a
single page. The measurements are kept here so the next lane that
reaches for a positive `tabindex` does not have to rediscover that it
does nothing inside a focused container.

### After

Door A, `/studios/464`, 1600x1000 dark, real clicks and real keys:

| leg | Auto tag | Delete |
|---|---|---|
| focus on open | **`BUTTON "Cancel"`** | **`BUTTON "Cancel"`** |
| footer, DOM order and x | `Confirm` 873, `Cancel` 961 (unchanged) | `Delete` 883, `Cancel` 961 (unchanged) |
| Enter | modal **0**, **zero mutations**, focus back on the Auto tag button | modal **0**, **zero mutations**, focus back on `Delete`, route still `/studios/464/scenes` |
| Escape | modal 1, zero mutations, focus still on Cancel | modal 1, zero mutations, focus still on Cancel |
| Tab then Enter | modal **1**, **zero mutations** (focus walks out past the last button and lands on `BODY`) | modal **1**, **zero mutations** |
| console errors | 0 | 0 |

Door B, `/studios/47` on the develop build, same shape:

| leg | Auto tag | Delete |
|---|---|---|
| focus on open | `BUTTON "Cancel"` | `BUTTON "Cancel"` |
| Enter | modal 0, zero mutations, focus back on the Auto tag button | modal 0, zero mutations, focus back on `Delete` |
| Tab then Enter | modal 1, zero mutations | modal 1, zero mutations |

The only writes the guard saw on any of those legs were the one
`ConfigurePlugin` from stash-tv per load on A and the one
`configureUISetting` per load on B. `patchDropped` was 2 on every
switch-on run and there were no console errors on any of them.

**Escape is Stash's, on both sides.** `AlertModal` renders a plain
react-bootstrap `Modal`, so Escape closes neither dialog, with the
switch on or off. That is unchanged by this lane and is the same
finding round 4 filed.

### The parity claim in the review needs a correction

The review says the owned Delete dialog is at parity with Stash's own
because both are Confirm-first, and that is true of the BEFORE state.
Re-measured here on the studio page with the switch off: Stash's own
Delete dialog puts `Delete` (danger) at x 883 and `Cancel` at 961, opens
with focus on the modal `div`, and one Tab lands on
`BUTTON.btn.btn-danger "Delete"`. So Stash's own studio Delete is
Confirm-first and **the owned page is now stricter than Stash there**,
deliberately, on the ruling. The performer lane reports the same of
Stash's own performer Delete dialog. Auto tag is the one place where
Stash itself chose the safe order and the owned page had substituted the
unsafe one; Delete is a place where the owned page now leads.

Stash's own Delete dialog also reads "Are you sure you want to delete
Brazzers?" where the owned one reads "Delete Brazzers?", which is N4's
evidence rather than this item's.

![Auto tag, before and after](shots/cmp-n1-autotag.png)

![Delete, before and after](shots/cmp-n1-delete.png)

---

## The band's answer to reduced transparency

`pages-studio/src/styles/responsive.css`.

The open ledger row. `.refract-sr-blur` answered
`prefers-reduced-transparency: reduce` with `filter: none` and
`opacity: 0.12`, where the theme's own performer band
(`08_misc_mid.css`), the owned performer page, the tag band and the
group band all answer 0.35. At 0.12 the wash is close to the removal
the comment beside it says it is not.

**Measured** on `/studios/464` at 1600x1000 in both modes with
`PROBE_MEDIA="prefers-reduced-transparency:reduce"`, from rendered
pixels, over the 14px strip of band above the title where nothing is
drawn but the wash:

| mode | before, mean rgb | before, channel spread | after, mean rgb | after, channel spread |
|---|---|---|---|---|
| dark | (20.4, 17.2, 17.7) | 4.3, 3.5, 2.5 | (30.9, 25.2, 18.7) | **11.7, 9.2, 2.5** |
| light | (239.5, 232.7, 239.3) | 2.2, 2.9, 4.3 | (239.6, 230.6, 228.6) | **2.1, 3.7, 11.9** |

**Nothing else moved.** Same runs, before and after:

| | before | after |
|---|---|---|
| `.refract-sr-blur` computed | `filter: none`, `opacity: 0.12` | `filter: none`, **`opacity: 0.35`** |
| band box | `[27, 76.8, 1546, 418.4]` | identical |
| elements with a `backdrop-filter` in the band | 0 | 0 |
| horizontal overflow | none | none |
| console errors | 0 | 0 |

**The band's ink**, from rendered pixels, ground sampled from the
element's own box:

| text | dark before | dark after | light before | light after |
|---|---|---|---|---|
| studio name | 15.39 | **13.32** | 15.56 | **14.65** |
| network cell name | 6.15 | 6.15 | 6.82 | 6.82 |
| network eyebrow | 6.26 | 6.26 | 6.89 | 6.89 |
| tile label | 6.15 | 6.15 | 6.82 | 6.82 |
| network cell count | 15.56 | 15.56 | 15.99 | 15.99 |

Only the studio name's ground moved, because everything else in the band
sits on a fill of its own rather than on the wash. Those four unchanged
readings are the round-4 review's own numbers to the hundredth, which is
the check that the change reached the wash and nothing else.

No `transform: none` beside the opacity, unlike the other three bands:
`.refract-sr-blur` has no transform to reset, and a reset for a property
nothing sets would be a line that says something untrue.

![the band under reduced transparency, before and after, both modes](shots/cmp-rt.png)

---

## What went to the ledger rather than into the bundle

`docs/briefs/owned-pages/LEDGER.md`. Four rows, on the ruling that this
lane owns `pages-studio/` only and that three of the four findings are
shared work across the owned pages.

- **N2, a hand-over destroys plugin-appended nodes and never gives them
  back.** Folded into the existing standby row rather than opened as a
  new one, with the studio page's own numbers from the review: 1,191 to
  318 to 1,190 nodes under `#studio-page` on the details-panel door and
  527 to 221 to 526 on the page-override door, the one node in each
  difference being the stand-in plugin's. The row already says the cure
  is a shared `useStandbyStage` the five routes call, and a fifth
  per-lane copy is the thing that row exists to prevent, so nothing was
  built here.
- **N3, door A leaves Stash's own header in the document at
  `display: none` with the first `.details-edit` in document order.**
  Filed on the same row, as the standing-state twin of N2, with the
  reading that it is not an accessibility defect (132 visible focusable
  elements with the switch on against 133 with it off) and that the same
  portal answer closes both.
- **N4, the hardcoded English labels.** A new row. It is all four owned
  pages, `plugin-api.ts` already publishes `formattedMessage()` for it,
  and fixing one of the four would have widened the divergence rather
  than closed it.
- **The rig row for `PROBE_CLICKS` is CLOSED.** The shared
  `tools/measure/probe.js` carries it, this lane proved both
  confirmations through it and through `PROBE_ACTIONS`' `clickSel`, and
  nothing was added to either shared file.

Two corrections to the ledger while in the file:

- **`useHandBack.ts` is at FIVE verbatim copies, not four.** Re-counted
  in the source: `pages/src/`, `pages-group/src/group/`,
  `pages-scene/src/scene/`, `pages-studio/src/studio/` and
  `pages-tag/src/tag/`. Written into the row about how a hand-over ends,
  whose own sentence about "the fourth copy is the moment to write it"
  is now a copy overdue.
- **A stale merge fragment was removed.** Three lines between the rig row
  and the entity-grid row were a truncated older copy of the entity-grid
  row spliced onto the rig row's tail (`(sharpness 0.79 to 0.94 ... after
  baking at / hover state could not be measured without it.`). The
  complete, newer copy of that row follows immediately and is untouched.

---

## Regression sweep

All on A unless marked, switch on, guard on, `pre-onepatch` on, purple,
`expr-regress.js` from the round-3 lane with the node count scoped to
`#studio-page`.

**Widths and modes**, 464, both modes at six widths:

| width | band | first visible tab x | kin | scope | nodes | overflow | errors |
|---|---|---|---|---|---|---|---|
| 1600 | `[27, 76.8, 1546, 418.4]` | 45.5 | 12 | 1 | 1,190 | no | 0 |
| 1440 | `[27, 76.8, 1386, 418.4]` | 45.5 | 12 | 1 | 1,190 | no | 0 |
| 968 | `[27, 111.8, 914, 472.6]` | 45.5 | 12 | 1 | 1,190 | no | 0 |
| 807 | `[27, 53.8, 753, 509.1]` | 45.5 | 12 | 1 | 1,190 | no | 0 |
| 600 | `[27, 53.8, 546, 553.6]` | 45.5 | 12 | 1 | 1,190 | no | 0 |
| 390 | `[27, 12, 336, 610]` | 45.5 | 12 | 1 | 1,190 | no | 0 |

Identical in dark and light at every step, one `.refract-sr` and one
host every time, and every band box is the round-4 review's own number
to the decimal.

One caveat rather than a finding: the first 1440 dark run read 1,190
nodes for the band and **221** for `#studio-page`, because the scene
list under the band had not finished mounting when the expression ran.
Re-run at the same width with the same prescripts it reads 1,190, with
every other value identical. It is a settle artefact of that one run,
not a state of the page.

**Determinism.** Three cold loads of 464 at 1600 dark: one
`.refract-sr`, one host, band `[27, 76.8, 1546, 418.4]`, first tab 45.5,
12 kin cells, scope 1, 1,190 nodes, zero modals, zero errors, every
time.

**Switch off.** A 464 at 1600 dark: owned false, zero `.refract-sr`,
zero hosts, **1,144** nodes, first tab still at 45.5, zero errors. The
review's own number.

**Sparse and empty**, 1600 dark, switch on:

| studio | band | kin | scope | errors |
|---|---|---|---|---|
| A 49 Lez Poo | `[27, 76.8, 1546, 184]` | 0 | 0 | 0 |
| A 50 SG-Video | `[27, 76.8, 1546, 137.4]` | 0 | 0 | 0 |
| A 347 OnlyFans | `[27, 76.8, 1546, 199.6]` | 0 | 0 | 0 |
| A 1839 lilijunex | `[27, 76.8, 1546, 283.7]` | 0 | 0 | 0 |
| B 30 (empty in every direction) | `[27, 76.8, 1546, 199.6]` | 0 | 0 | 0 |
| B 46 SG-Reels | `[27, 76.8, 1546, 137.4]` | 0 | 0 | 0 |
| B 47 One By Day | `[27, 76.8, 1546, 478.7]` | 0 | 0 | 0 |

Every one of those is round 3's number unchanged, and B's three run
through the `StudioPage` door with no `.refract-sr-host`, which is that
door working.

**Neither server holds a preview key after the lane.**
`{ configuration { ui } }` on A holds 52 `refract.*` keys and not one is
an `own*Page`, a `webgl*` or a `studioPageDevMount`; `refract.accent`
still reads `purple` and `refract.lightMode` still reads `0`. On B the
`refract` object is absent entirely.

---

## What this lane did not do, and why

- **The standby port (N2, N3).** Ruled to the ledger. It is a shared
  module for five routes and a fifth per-lane copy is the defect the
  row names.
- **The localised labels (N4).** Ruled to the ledger. It is four
  `ActionBar.tsx` files and one pass.
- **`08_misc_mid.css`'s `#fff` hover ink on every other `.details-edit`
  secondary (1.00:1 in light), and the edit form's Save button at
  1.29:1.** The round-4 review filed both as theme rows that reach every
  entity page's edit form. Not this bundle, not this round.
- **The `data-refract-other-scope` marker, one veil token for the four
  bands, the two foundations tokens, and the disclosure-weight
  divergence.** Open ledger rows that are either another lane's file or
  a ruling.
- **A visual reorder of the confirmation footer.** Built, measured,
  reverted; the reasoning is under N1 above.

## Corrections to the review

One, and it is small. The review says the owned Delete dialog is at
parity with Stash's own because both are Confirm-first. That was true
before this lane; measured here, Stash's own studio Delete dialog is
Confirm-first and one Tab lands on its danger button, so after this
change the owned page is deliberately stricter than Stash on Delete and
matched to it on Auto tag. The review's Auto tag finding reproduced
exactly, and the Delete half of it is new here rather than a
contradiction.

## The dev plugins are gone

`refract-studiofix4-dev` and `aaa-a-refract-studiofix4-dev-css` were
removed from `C:\Users\ethork\.stash\plugins\` and from the develop
fixture's own plugins path, both servers were reloaded, and neither
lists either id. The intermediate `aaa-refract-studiofix4-dev-css`
directory from before the rename is gone too. The theme's own deploy
directory was never written from this lane and `DEPLOYED_FROM.txt` still
ends at the overseer's `5ce3b53` line.

## What the template got wrong for this page

One addition, and it is the rig finding at the top of this log: the
two-dev-plugin recipe's rule for the stylesheet half ("an id that sorts
before `refract`") is necessary and not sufficient while another lane's
CSS dev plugin is installed. The scene lane's ships the whole tail of
the theme's CSS list, `refract-studio.css` included, so it shadowed this
lane's edits with the theme's own rule and the only symptom was a
computed value that disagreed with the file on disk. The template should
say: check the other CSS dev plugins' ids and their file lists, and when
a computed value disagrees with your source, walk `document.styleSheets`
and print the href beside the rule before doubting anything else.
