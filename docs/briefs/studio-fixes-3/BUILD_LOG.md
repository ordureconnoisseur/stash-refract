# Studio page fixes, round 3: build log

The lane that answers `docs/briefs/review3-studio/REVIEW.md` (reviewer
branch `review3-studio`, merged into `entity-pages` at b6abfc9).
Worktree `Projects\stash-refract-studiofix3`, branch `studio-fixes-3`,
off `entity-pages` at b6abfc9. Three findings to fix (R1 to R3); R4 is
inherited from Stash and goes to the ledger.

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
