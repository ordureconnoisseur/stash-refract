# Studio page fixes, round 3: build log

The lane that answers `docs/briefs/review3-studio/REVIEW.md` (reviewer
branch `review3-studio`, merged into `entity-pages` at b6abfc9).
Worktree `Projects\stash-refract-studiofix3`, branch `studio-fixes-3`,
off `entity-pages` at b6abfc9. Three findings to fix (R1 to R3); R4 is
inherited from Stash and goes to the ledger.

## Commits

| Finding | Commit | Files |
|---|---|---|
| R1 | `4bc5c0b` | `pages-studio/src/studio/ActionBar.tsx`, `pages-studio/src/plugin-api.ts`, dist |
| R2 | `88a1a18` | `pages-studio/src/styles/cascade.css`, dist |
| R3 | `1f9b1b9` | `pages-studio/src/styles/studio.css`, `pages/src/styles/pages.css`, both dists |
| R4 and the ledger | `681910c` | `docs/briefs/owned-pages/LEDGER.md`, this log, shots |

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both
exited 0 before every one of them, and brace balance was checked on every
CSS file touched. `refract.js` is untouched by this lane and still
matches the deployed copy with `\r` stripped from both sides, as do
`css/04_filters.css`, `css/08_misc_mid.css`, `css/10_pills_badges.css`,
`css/14_light.css`, `css/18_entity_pages.css` and
`pages/dist/refract-pages.js`.

**The two dev plugins are gone.** `refract-studiofix3-dev` and
`aaa-refract-studiofix3-dev-css` were removed from
`C:\Users\ethork\.stash\plugins\` and from the develop fixture's own
plugins path, both servers reloaded, and neither lists either id. The
theme's own deploy directory was never written from this lane;
`DEPLOYED_FROM.txt` still ends at the overseer's `8596f2a` line.

## Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998`, REAL database, `StudioDetailsPanel` door |
| Stash B | the throwaway develop build at `http://localhost:9992`, disposable database, `StudioPage` door, its own plugins path under the session scratchpad |
| Theme build beside the bundle | `C:\Users\ethork\.stash\plugins\refract\`, harness fingerprint `cf42ddf8e881`, `DEPLOYED_FROM.txt` ends `FULL TREE 8596f2a entity-pages (overseer, v1.25.0 candidate after fix round 2) 2026-09-07 04:35`. Never written from this lane |
| Baseline check | before any edit, `refract.js`, `pages-studio/dist/*`, `pages/dist/*`, `css/04_filters.css`, `css/08_misc_mid.css`, `css/10_pills_badges.css`, `css/14_light.css`, `css/18_entity_pages.css` in this worktree were identical to the deployed copies with `\r` stripped from both sides. Every "before" number is this tree's own state |
| Bundle measured | this lane's two dev plugins, `refract-studiofix3-dev` (script, id sorts after `refract` so it loads first and its patch is the outer one) and `aaa-refract-studiofix3-dev-css` (stylesheet, id sorts before `refract` so it loads last and wins ties), installed on BOTH servers. The CSS plugin carries `refract-studio.css` AND `refract-pages.css`, because R3 reaches the performer page |
| No dev seed | the round-2 dev plugin shipped a `dev-seed.js` that set `refract.ownStudioPage = "1"` in every real browser, and the review closed that as a ledger row. This lane's dev plugins carry no seed at all; the flag is seeded per run by a prescript and nowhere else |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9249, `PROBE_LANE=studio-fixes-3`, plus one addition described below |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-fullops.js`, `pre-clear.js`, one seed (`pre-ownStudioPage-on.js` or `-off.js`), then `pre-onepatch.js` |
| Studios used | A: 464 Brazzers. B: 47 One By Day, 1 Meridian Pictures |

**Nothing was written to either database.** The write guard was on for
every run, on both servers. Its regex was checked against
`metadataAutoTag` BEFORE the first click and already carries it, so
nothing was added to the shared guard. Across the R1 runs it swallowed
one `ConfigurePlugin` from stash-tv per load on A, one
`configureUISetting` per load on B (the seeded key being pushed and
refused), and every `MetadataAutoTag` the clicks produced.

### The one probe addition

`PROBE_CLICKS="x,y;x2,y2"` in this lane's private copy: a real pointer
press and release at each point in turn, 1200 ms apart. `PROBE_DRAG`
can already do one click with a zero delta, and R1 needs two, because
the second target (a button inside a confirmation dialog) does not
exist until the first click has landed. Ledger row.

### The two dev plugins, and proving the hand-over

`pre-onepatch.js` wraps `PluginApi.patch.instead` and drops every
registration of `StudioPage` and `StudioDetailsPanel` after the first,
reporting the count. Every run in this log reported **2 dropped** and
`["StudioPage", "StudioDetailsPanel"]` registered, so the component on
screen was this lane's build and `next` was Stash's own component.

---

## R1. Auto tag fired an irreversible library mutation with no confirmation

`pages-studio/src/studio/ActionBar.tsx`, `pages-studio/src/plugin-api.ts`.

A copy of `pages-tag/src/tag/ActionBar.tsx`, which already carries this
fix with a comment naming the fault: the three message ids, the English
fallback, the `AutoTagWarning` component, the second `AlertModal`, and
the ellipsis on the label. `plugin-api.ts` gained `formattedMessage()`,
the tag page's helper verbatim, so the three lines a user reads are
Stash's own localised strings rather than a paraphrase; the English
constants are the fallback for a Stash that does not publish react-intl.
The click now opens the dialog, `onConfirm` runs the mutation and
`onCancel` runs nothing. The button is also disabled when the registry
has no `AlertModal`, because a control that cannot confirm must not fire.

**Measured with a real pointer** (`PROBE_CLICKS`, CDP
`Input.dispatchMouseEvent`), 1600x1000, dark, guard on, `patchDropped: 2`
on every run.

Door A, `/studios/464`, switch on:

| | before | after |
|---|---|---|
| label | `Auto tag` | **`Auto tag…`** |
| accessible name (Chrome AX tree) | `Auto tag` | **`Auto tag…`** |
| button box | `[100.2, 452.2, 74.1, 28]` | `[100.2, 452.2, 81.4, 28]` |
| `.modal-dialog` after the click | **0** | **1** |
| mutations on the wire after the click | **`MetadataAutoTag {"input":{"studios":["464"]}}`** | **none** (`swallowed` 1, the stash-tv `ConfigurePlugin` only) |
| after Cancel | n/a | modals 0, **no mutation** |
| after Confirm | n/a | modals 0, `MetadataAutoTag` |
| console errors | 0 | 0 |

The dialog's three paragraphs, read out of the rendered DOM:

- Auto tag content based on file paths.
- This will attempt to match your content against existing metadata.
- This process cannot be undone and may produce incorrect matches.

Which is word for word what Stash's own page shows with the switch off,
measured the same way in the same run shape.

**The body Confirm sends is Stash's own, character for character.** The
shared guard truncates its swallow log at 160 characters, so a
`pre-fullops.js` prescript records the whole body of any
`MetadataAutoTag` that reaches the wire (it only observes; the guard
still swallows). Both strings below are the full recorded body:

| | body |
|---|---|
| switch off, Stash's own page, Confirm | `{"operationName":"MetadataAutoTag","variables":{"input":{"studios":["464"]}},"query":"mutation MetadataAutoTag($input: AutoTagMetadataInput!) {\n  metadataAutoTag(input: $input)\n}"}` |
| switch on, owned page, Confirm | identical |

Door B, `/studios/47` on the develop build, same three legs:

| | switch on, after |
|---|---|
| label and accessible name | `Auto tag…` |
| click | modal 1, **zero mutations** |
| Cancel | modal 0, zero mutations |
| Confirm | `{"operationName":"MetadataAutoTag","variables":{"input":{"studios":["47"]}},"query":"mutation MetadataAutoTag($input: AutoTagMetadataInput!) {\n  metadataAutoTag(input: $input)\n}"}` |
| the same body from Stash's own page, switch off | identical |

**One deliberate difference from Stash's own dialog, and it is the tag
page's.** Stash's `DetailsEditNavbar` reaches for its own `Modal` with a
title row and a `Cancel` (primary) then `Confirm` (danger) footer;
`AlertModal` renders `Confirm` (danger) then `Cancel` (secondary) and no
title. Both are Stash's own components. The owned pages use `AlertModal`
because it is the one in the registry and the one the tag page already
took, so the three owned pages that draw this control now draw one
dialog rather than three.

Zero console errors on all ten runs of this finding.

![Auto tag, before and after](shots/cmp-autotag.png)

---

## R2. The Auto tag label went white on a pale ground on hover, in light

`pages-studio/src/styles/cascade.css`.

**Cause, confirmed against the cascade rather than read.**
`08_misc_mid.css:1363`,
`body.stash-liquid-glass .details-edit .btn.btn-secondary:hover:not(:disabled)`
at (0,6,1), sets `color: #fff !important` and has no light arm anywhere
in the theme. Round 2 took the row's hover BACKGROUND into light in this
file and never took the ink, so half the row's hover was the bundle's and
half was the theme's, and the half it did not take was the half that
needed a mode.

**Fix.** One declaration, scoped to the one button that needed it:
`color: var(--text) !important` on
`body.stash-liquid-glass.refract-light .refract-sr-action-row .btn.btn-secondary:hover:not(:disabled)`
at (0,7,1), which is one selector above 08 and answers its `!important`
in kind. `--text` is 6.5's own hover step and the value the resting arm
already carries.

Edit and Delete are deliberately left alone: Edit's light hover ink is
`--accent-ink` from 14_light's primary block, which already outranks 08,
and Delete is not a `.btn-secondary` at all, so it keeps the dark danger
ink this file gives it at rest. Writing the ink across the whole row
would have taken Edit off the accent for no reason.

**Measured** on 464 at 1600 in **light**, one run per button per accent,
a real pointer on the button (`PROBE_HOVER`, CDP
`Input.dispatchMouseEvent`), a screenshot per run, ground = the modal
pixel of the button's own box inset 3px, ink = the computed colour
composited over that ground. The extreme rendered pixel in the same box
is given beside it, which is the number the review quoted.

| accent | button | ground | before | after |
|---|---|---|---|---|
| purple | Edit | `(231, 210, 250)` | 8.18 | 8.18 |
| purple | **Auto tag** | `(231, 210, 250)` | **1.40** (extreme 1.39) | **12.42** (extreme 11.90) |
| purple | Delete | `(251, 210, 210)` | 6.76 | 6.76 |
| yellow | Edit | `(234, 220, 200)` | 7.97 | 7.97 |
| yellow | **Auto tag** | `(234, 220, 200)` | **1.35** (extreme 1.34) | **12.86** (extreme 12.32) |
| yellow | Delete | `(251, 210, 210)` | 6.76 | 6.76 |
| blue | Edit | `(207, 221, 251)` | 8.21 | 8.21 |
| blue | **Auto tag** | `(207, 221, 251)` | **1.36** (extreme 1.35) | **12.65** (extreme 12.23) |
| blue | Delete | `(251, 210, 210)` | 6.76 | 6.76 |

The three before numbers are the review's three to the hundredth.

**Dark is untouched**, which a `.refract-light` rule cannot reach but is
worth a measurement rather than an argument. Same page, purple, hover:

| button | ground | ink | contrast |
|---|---|---|---|
| Edit | `(41, 23, 58)` | `rgb(255,255,255)` | 16.43 |
| Auto tag | `(41, 23, 58)` | `rgb(255,255,255)` | 16.43 (extreme 15.92) |
| Delete | `(62, 21, 20)` | `rgb(248,113,113)` | 5.74 (extreme 5.53) |

Zero console errors on every run.

![the Auto tag hover in light, before and after](shots/cmp-r2-hover.png)

---

## R3. Both text disclosures lost contrast on hover in light, and so did the performer page's

`pages-studio/src/styles/studio.css`, `pages/src/styles/pages.css`.

`.refract-sr-kin-more` and `.refract-sr-more` share one rule and read
`color: var(--accent-bright)` on hover. In dark `--accent-ink` IS
`--accent-bright`, so the only thing that moved under a real pointer was
the underline; in light the two tokens differ and the hover moved the
wrong way. Both now take the house glaze the tag and group pages took in
their round-2 pass: the ink stays `--accent-ink` and `--accent-tint`
arrives underneath, with the underline kept because it is the half that
already worked and it survives forced-colors.

**The glaze needed a box, and the box could not move.** Unlike
`.refract-tr-reveal` and `.refract-gr-more`, both studio controls are
`padding: 0`, so a bare fill hugs the glyphs. Padding would have shifted
them: the network disclosure is the flex-end item of its row and the
description's More is flush with the paragraph above it, so 6px of side
padding moves one 6px left and the other 6px right. The glaze is
therefore also painted as `box-shadow: 0 0 0 4px var(--accent-tint)`: an
outer shadow paints outside the border box, is clipped from under it so
the two alphas cannot stack, follows the same `--radius-sm`, and costs
nothing in layout. Sampled 2px outside the left edge and 2px above the
top edge of each control on the hover screenshots, the shadow reads the
same colour as the fill inside the box, which is what "cannot stack"
looks like in pixels:

| control, mode | inside the box | 2px left of it | 2px above it | before, outside |
|---|---|---|---|---|
| kin-more, light | `(246,238,252)` | `(246,238,252)` | `(245,237,251)` | `(254,254,254)` / `(253,253,253)` |
| kin-more, dark | `(30,20,40)` | `(30,20,40)` | `(30,20,40)` | `(11,11,11)` |
| More, light | `(246,238,252)` | `(246,238,252)` | `(245,237,251)` | `(254,254,254)` / `(253,253,253)` |
| More, dark | `(31,21,41)` | `(31,21,41)` | `(30,20,40)` | `(12,12,12)` |

**And the performer page had it too.** Checked as asked:
`pages/src/styles/pages.css:755`, `.refract-pr-more:hover`, is the same
two declarations. It is fixed in the same pass and needed no shadow,
because that control already carries `0.15rem 6px` of padding.

**Measured** with a real pointer (`PROBE_HOVER`), rendered pixels, ground
= the modal pixel of the control's own box inset 2px, ink = the computed
colour composited over it. Studio 464 at 1600 for the network
disclosure; B's studio 47 at 600 for the description disclosure, which is
the width where the clamp is 4 and the control exists; performer 201 at
1600. Purple accent.

| control | mode | rest before | hover before | rest after | hover after |
|---|---|---|---|---|---|
| `.refract-sr-kin-more` | light | 11.36 | **3.92** | 11.36 | **10.12** |
| `.refract-sr-kin-more` | dark | 7.45 | 7.45 (no change at all) | 7.45 | **6.70** |
| `.refract-sr-more` | light | 11.36 | **3.92** | 11.36 | **10.12** |
| `.refract-sr-more` | dark | 7.40 | 7.40 (no change at all) | 7.40 | **6.64** |
| `.refract-pr-more` | light | 11.19 | **3.87** | 11.12 | **9.88** |
| `.refract-pr-more` | dark | 7.24 | 7.27 (no change at all) | 7.22 | **6.52** |

The three light hover numbers before are the review's 3.92 and its
prediction for the performer page. Every after number clears 4.5 in both
modes, and in dark the hover is now visible at all, which it was not.
The dark numbers fall because the glaze lightens the ground under an
unchanged ink; that is the trade the house pattern makes and it lands at
6.5 rather than at the floor.

**Geometry, every leg, both modes:**

| control | box before | box after |
|---|---|---|
| `.refract-sr-kin-more` | `[1500.9, 294.2, 53.6, 16.8]` | identical |
| `.refract-sr-more` | `[45.5, 420.5, 26.7, 16.2]` | identical |
| `.refract-pr-more` | `[425.5, 690.4, 41.3, 21.9]` | identical |

No horizontal overflow and zero console errors on all twelve runs.

The ledger row "the reveal control's hover is a no-op in `pages/` and
`pages-studio/`" is closed with these numbers.

![the network disclosure hovered in light, before and after](shots/cmp-r3-hover.png)

---

## R4, and where it went

`docs/briefs/owned-pages/LEDGER.md`, the inherited-from-Stash section.

Re-read from Chrome's accessibility tree over CDP on `/studios/464` at
1600 rather than taken on the review's word. Of the band's 30 buttons and
links, three announce as `button` with an empty name (the link, Twitter
and Instagram dropdown toggles) and five announce as `0` (the rating
stars). The same run shows the band DOES name its own controls: "Add to
favourites", "Mark as organised", "Auto tag…", "All 21 sites",
"stashdb.org" with the UUID as its description, and every network cell by
studio and count. So the surface already sets a higher bar than the two
controls it inherited unchanged, which is the whole reason the gap shows
here. `ExternalLinkButtons` and `RatingSystem` are Stash's, so this is
not a lane fix; the row is filed with the measurement.

---

## Regression sweep

All on A unless marked, switch on, guard on, `pre-onepatch` on, purple.

**Widths and modes**, 464, both modes at six widths:

| Width | band | first visible tab x | kin cells | scope | nodes | overflow | errors |
|---|---|---|---|---|---|---|---|
| 1600 | `[27, 76.8, 1546, 418.4]` | 45.5 | 12 | 1 | 1,574 | no | 0 |
| 1440 | `[27, 76.8, 1386, 418.4]` | 45.5 | 12 | 1 | 1,574 | no | 0 |
| 968 | `[27, 111.8, 914, 472.6]` | 45.5 | 12 | 1 | 1,574 | no | 0 |
| 807 | `[27, 53.8, 753, 509.1]` | 45.5 | 12 | 1 | 1,574 | no | 0 |
| 600 | `[27, 53.8, 546, 553.6]` | 45.5 | 12 | 1 | 1,574 | no | 0 |
| 390 | `[27, 12, 336, 610]` | 45.5 | 12 | 1 | 1,574 | no | 0 |

Identical in dark and light at every step, and every band box is round
2's own number to the decimal, so nothing in this lane moved the page it
was not aiming at.

**Node count, before and after this lane**, measured by putting the
pre-lane `dist` back into the dev plugin and taking the same reading:
1,574 before, 1,574 after, band `[27, 76.8, 1546, 418.4]` in both, label
`Auto tag` before and `Auto tag…` after. The second `AlertModal` costs
nothing while it is closed, which is the answer to the obvious worry
about adding one.

**Determinism.** Three cold loads of 464 at 1600 dark: one `.refract-sr`,
one host, band `[27, 76.8, 1546, 418.4]`, 12 kin cells, scope 1, 1,574
nodes, zero errors, every time.

**Switch off.** A 464: owned false, zero `.refract-sr`, zero hosts, 1,528
nodes, first tab still at 45.5, zero errors.

**Sparse and empty**, 1600 dark, switch on:

| Studio | band | kin | scope | errors |
|---|---|---|---|---|
| A 49 Lez Poo | `[27, 76.8, 1546, 184]` | 0 | 0 | 0 |
| A 50 SG-Video | `[27, 76.8, 1546, 137.4]` | 0 | 0 | 0 |
| A 347 OnlyFans | `[27, 76.8, 1546, 199.6]` | 0 | 0 | 0 |
| A 1839 lilijunex | `[27, 76.8, 1546, 283.7]` | 0 | 0 | 0 |
| B 30 (empty in every direction) | `[27, 76.8, 1546, 199.6]` | 0 | 0 | 0 |
| B 46 SG-Reels | `[27, 76.8, 1546, 137.4]` | 0 | 0 | 0 |
| B 47 One By Day | `[27, 76.8, 1546, 478.7]` | 0 | 0 | 0 |

Every one of those band boxes is round 2's number unchanged.

**Neither server holds a preview key after the lane.**
`{ configuration { ui } }` on A holds 52 `refract.*` keys and not one is
an `own*Page`, a `webgl*` or a `studioPageDevMount`; on B the `refract`
object is empty.

---

## What this lane did not do, and why

- **08_misc_mid's `#fff` hover ink on every other `.details-edit`
  secondary.** The review noted the same rule catches Stash's own edit
  rows (the edit form's "Set image..." is a `.btn-secondary` on a
  near-white ground with the switch off). That is the theme's rule on a
  theme surface, shared with every entity page's edit form, and R2's
  ruling was about the owned page's action row. Fixing it in
  `08_misc_mid.css` would be a theme-wide light-mode change measured on
  surfaces this lane did not open. Left where the review put it, beside
  the review's other note about the edit form's Save button ink in light,
  which is the same block.
- **The three unnamed dropdown toggles and the five `0` stars** (R4).
  Stash's components, named as Stash names them; a `title` on them is an
  upstream change. Ledger.
- **The other open ledger rows this surface touches**: the
  `data-refract-other-scope` marker, one veil token for the four bands,
  the fifth copy of `useHandBack.ts`, the two foundations tokens, and the
  disclosure-weight divergence between the studio and group pages. None
  of them is in this round's three, and each is either another lane's
  file or a ruling.

## Corrections to the review

None. All three findings reproduced to the review's own decimals before
the fix: 1.40 / 1.35 / 1.36 on the Auto tag hover under three accents,
3.92 on the two disclosures, and the `MetadataAutoTag` body on the wire
with `.modal-dialog` at 0.

## What the template got wrong for this page

Nothing new. Two notes for whoever runs the next round:

- `stamped.sh` prints the fingerprint of `REFRACT_DEPLOY`, which defaults
  to `.stash/plugins/refract`. The develop fixture on :9992 has its own
  plugins path, so a run against B prints A's fingerprint unless
  `REFRACT_DEPLOY` is set to the fixture's copy. Every B run in this log
  sets it.
- The dev plugins have to be installed in BOTH plugin paths. A
  `reloadPlugins` on :9992 succeeds and reports nothing whether or not
  the plugin is there.
