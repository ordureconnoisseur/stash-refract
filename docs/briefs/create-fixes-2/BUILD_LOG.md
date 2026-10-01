# Build log: create page fixes, round 2 (create-fixes-2)

| | |
|---|---|
| Tree | `C:\Users\ethork\Projects\stash-refract-createfix2`, branch `create-fixes-2`, from `entity-pages` at `d6ca0ae` |
| Brief | review-create (`review-create` at `6e32299`) findings F1 to F12 and the F13 items named in the lane prompt |
| Bundle | `pages-create/` only. `refract.js` and the theme's CSS untouched (`git diff d6ca0ae -- refract.js css` is empty) |
| Rig | probe copy on port 9235, `PROBE_LANE=create-fixes-2`; substituting proxy (`subproxy.js`, the create lanes') on :9275 serving this tree's whole manifest over the auth proxy :9998, and a second on :9276 serving `d6ca0ae` (the create-fix worktree, read only) for before numbers; prescript = the shared `pre-all.js` copied unedited, then the review-create segments (body recorder, `refract.ownCreatePage` seed, `__fakeCreate` local answer, state snapshot), then this lane's segment (a local `TagCreate` answer behind `__fakeTag`, a long-task observer). Read-side stubs per run: `pre-fail.js` (search fails), `pre-addtag.js` (one tag the library lacks on every scrape answer), `pre-perf.js` (first-moment marks), `pre-off.js` (switch off). |
| Writes | none. Every mutation was swallowed by the guard or answered in the probe browser (`performerCreate`, `tagCreate`). No deploy. |

Commits: `63f1386` stage 1 (layout); `2aba9e7` stage 2 (behaviour); `500e2f3`
drawer gap at 807 and the touch floor in the drawer; the commit carrying this
log (scroll to the top on hand-back, the log, shots).

Shots are JPEG in `shots/`; `before-*` are the review's frames (the deployed
`d6ca0ae`), `after-*` this tree. Every number below was read from the probe on
the lossless PNGs in the lane's scratch.

## The findings, one by one

**F1. The hole above "Add to library".** The pair stretched both columns to the
card's height and the actions were pushed to the bottom with `margin-top: auto`.
Now each side sizes to its content (`align-items: start`) and the actions follow
the back in flow, as the Mint's board C draws them. Name only ("Zqxv
Plorbington"), 1440: back 186px tall (was 509), "Add to library" at y 266 (was
590). Same at 968 (y 301) and 807 (y 243); the phone keeps its fixed bar. For a
full record Add no longer aligns to the card's bottom edge (create-mint's rule):
it sits 24px under the back, which is the Mint's composition.
`before-d1440-sparse-composed.jpg`, `after-d1440-I-sparse.jpg`,
`after-l1440-I-sparse.jpg`.

**F2. "Back to search" kept nothing.** The composed state (draft, chosen picture,
added pictures, broken marks, baseline) is now kept when going back, keyed by the
record (source plus stash-box id, else its first link, else name and place) or,
by hand, by the name it started from. Picking the same card restores it exactly;
picking another card, or starting someone else by hand, asks first when the kept
draft has changes, in the leave question's voice: "Drop your changes to Tiffany
Watson? They are not saved anywhere. Cancel keeps them; pick Tiffany Watson's
card again to go back to them." The stage says the draft is kept, under the
field, with "Go back to them". A kept, changed draft still arms the leave prompt.
A by-hand draft holding only the name is not asked about (the name is still in
the field). Measured (Tiffany Watson, 1440): picture 3 and disambiguation "kept
probe", Back to search: stage shows "Your changes to Tiffany Watson are kept";
same card: picture 3 of 17, "kept probe", no dialog; another card with Cancel:
one confirm, stage unchanged; "Go back to them": restored; navbar Performers:
the leave confirm, Cancel stays; another card with OK: Watson (Straight College
Men) composes clean, picture 1. `after-d1440-K-kept-stage.jpg`.

**F3. Faces wrapped at 17 and more.** One row at every width: the row is a
sideways scroller, centred while its frames fit, with the 6.10 accent thumb on
desktop, the edge that hides frames faded (a mask, so the overflow reads as
"more this way"), and the chosen frame scrolled into view. The "+" left the
scroller and sits beside it, always in reach. Mona Azar (31 pictures): 31
frames, one row, 113px tall at 1440, 968 and 807 (was 188 for 17 frames), 92px
at 600 and 390, no horizontal page overflow at any width. Tiffany Watson (17):
one row. `before-d1440-composed-faces-wrap.jpg`, `after-d1440-C-composed.jpg`,
`after-d600-C-composed.jpg`, `after-d390-C-composed.jpg`.

**F4. Image-less results drew blank cards.** An answer with no pictures at all
is drawn as the Mint's name chips under the field: 44px pills, the name at
`--fs-body`/600, what tells two of a name apart (disambiguation, birth year,
country) muted after it, the ringed one ringed like the ringed card, the same
roving keyboard stop as the cards, "Reading Freeones" while the record is read.
Freeones "Tiffany Watson": one chip 44px tall, the copy "Pick a name to read its
record."; picking it read the record and composed (11 lines, 1 picture).
`before-d1440-freeones-results.jpg`, `after-d1440-H-freeones-chips.jpg`,
`after-d1440-H-freeones-composed.jpg`.

**F5. The stage's plate had no "This is a different X".** The stage's library
plate now carries it; it starts the performer by hand with the typed name and
opens the drawer at Disambiguation. "Mia Kay": "Mia Kay is already in your
library, 2 scenes. Open her page  This is a different Mia Kay"; the link opened
the drawer, Name "Mia Kay", focus in Disambiguation.
`before-d1440-library-plate.jpg`, `after-d1440-F-library-plate.jpg`,
`after-d1440-F-different.jpg`.

**F6. 32px text actions on a phone.** At `max-width: 768px` or a coarse pointer,
every text action is 44px ("Back to search", "Use no picture", the hand-back,
the plate links, "Correct something", "Go back to them", the way back from
Stash's form) and so is every control in the drawer (fields, Stash's pickers and
date buttons, the small add buttons, the remove crosses, tag chips, the custom
fields collapse button). Under 44 at 600 and 390 on the composed stage: 0 (was
3). In the drawer at 390: only the react-select inner inputs (inside 44px
controls) and the auto-tag checkbox (inside its 44px label). Desktop keeps the
tighter 32px links.

**F7. Focus fell to `<body>`.** (a) Refused save: Add uses `aria-disabled`
while saving instead of `disabled`, so focus stays on it beside the `role=alert`
message; measured focus on "Add to library" after the guard's empty answer.
(b) Try again: focus goes to the field while the search runs and onto the new
"Try again" if it fails again; measured both (fail: the new Try again; success:
the field, 10 cards). (c) The drawer: when its opener is gone (by hand), focus
goes to "Correct something"; measured after "Back to the card" and after Escape.
Also: "Reload scrapers" keeps focus (aria-disabled), and an "add as a new tag"
chip hands focus to the next chip or the tag picker once its tag exists
(measured: `input.react-select__input`). `after-d1440-G-refused.jpg`,
`after-d1440-R-retry-fail.jpg`.

**F8. The grey rim on the date fields in light.** The rim was Stash's own
`.text-input` inset shadow (`rgba(16,22,26,0.3) 0 0 0 1px inset` plus a 1px
drop), invisible on dark ground. Cleared on this page's date inputs; focus wears
the theme's input ring (`0 0 0 3px` accent at .10). Light 968 and 1440: Birthdate
and Death date read as the same fills as every other field.
`before-l-vs-d1440-date-field-rims.jpg`, `after-l968-D-drawer.jpg`,
`after-l1440-D-drawer.jpg`.

**F9. No accent outline on hover.** Hover is the Mint's tint .08 plus a 1px
accent outline at .4 drawn inside the cell: computed
`rgba(168,85,247,0.08)` / `solid 1px rgba(168,85,247,0.4)` under a real pointer.
`before-d1440-line-hover.jpg`, `after-d1440-line-hover.jpg`.

**F10. The drawer over the card at 968.** Between 769 and 1100 the pair steps to
the page's left edge while the drawer is open, and the drawer narrows only where
560 would cover the card (to 400 at the narrowest). 968: card 28 to 368, drawer
from 396 (was card to 438 under a drawer from 396). 807: card to 368, drawer 400
wide from 395. 1100 and up unchanged. Departure kept: the Mint's drawer is
560px; below 976 it is narrower, because the Mint's other rule (the card stays on
stage and follows every keystroke) is the one that matters at those widths.
`before-d968-drawer-d807-composed-d600-composed-drawer.jpg`,
`after-d968-D-drawer.jpg`, `after2-d807-D-drawer.jpg`.

**F11. "Use Refract's create page" alone at the far right.** It now sits in
Stash's form column (the `col-md-8` beside the image column) above the form's
title, with a back glyph and "It starts from the name; nothing typed here is
carried over.": at 1440 the link at x 499, the title at x 499 (was a lone link
at x 1265); at 390 at the top of the page. The hand-back also scrolls to the
top now: at 390 the link had been 927px above the screen, because the hand-back
link is at the end of the composed page. `before-d1440-handback.jpg`,
`after-d1440-L-handback.jpg`, `after-l390-L-handback.jpg`.

**F12. Field size and Escape.** The field is the Mint's 64px with 24px/500
type on arrival and 56px with 20px once there is an answer (measured 64 /
24.0px, 56 / 20.0px at 1440, 968, 807). Departure kept: neither size is a rung of
the type ladder (21 and 28 are); the Mint sized the page's one object to be read
across a room, so the two are kept as rem literals (1.7143rem, 1.4286rem). The
phone keeps 56px at `--fs-lg`, as before. Escape on a stage with nothing to pick
does what "Fill in by hand" does, from the field or from the page itself (a menu
or a candidate that takes Escape first stops it): measured from the empty
arrival, the drawer opened with focus in Name. `after-d1440-E-escape-byhand.jpg`.

## F13 items

**Two leave prompts after a hand-back and return.** Stash's form stays mounted
under the owned page, so anything typed into it during the hand-back stayed
there, dirty and hidden, with its Prompt armed beside the owned page's.
"Use Refract's create page" now resets it first: a replace to a different `?q=`
(Stash's form takes its initial name from `?q=` with formik's
`enableReinitialize`, so it resets to clean), then, after the reset has run,
back to the name. If Stash's form holds changes, Stash's own question asks once
at the first replace, and Cancel keeps Stash's form as it is. Measured, 1440
dark and 390 light: hand back, type into Stash's Disambiguation, return with
Cancel: one dialog ("Unsaved changes. Are you sure you want to leave?"), still
Stash's form, the typed text kept; return with OK: one dialog, the owned page,
10 results, Stash's form clean behind it; then a changed owned draft and the
navbar: exactly one dialog, the owned page's ("Leave without adding Tiffany
Watson? ..."). No push: Back still leaves the route.

**The stash-ID search box.** The Mint does not have one (its only stash ID is the
StashDB chip on the card's back, which this page draws), so none was added.

**Reload scrapers.** Exercised up to the swallowed `ReloadScrapers`: focus stays
on the item, the menu stays open with the list, the toast says "Reloaded
scrapers". Found and fixed: after a reload the page re-read the scraper list
`cache-first`, which answers with the list from before the reload; it now reads
from the network. (Under the guard the toast shows although nothing reloaded;
that is the guard's empty answer, as the review noted.)

**Tag creation**, answered locally with made-up ids (`TagCreate` returns ids
888881 and up in the probe browser only). Mia Mor with one stubbed tag the
library lacks: the chip "Zq probe unmatched" sent one `TagCreate`, the tag
landed in Stash's tag picker, the chip went, and focus moved to the picker (it
fell to `<body>` before: the busy chip disabled itself, and the row was looked
up after its list had unmounted). Stash's own TagSelect "Create \"Zq probe
tag\"" sent the second; both tags on the back; "Add to library" (answered
locally) sent `tag_ids: ["888881", "888882"]` with the chosen picture. Found and
fixed on the way: Escape inside Stash's tag or country picker never closed the
drawer, because react-select calls `preventDefault` on every Escape; the drawer
now reads Escape in the capture phase and lets only an open menu or an open date
picker take it. `after-d1440-T-tag-chip.jpg`. The made-up tag answers lack
some `TagData` fields, so Apollo logs missing-field warnings in those runs; that
is the stub's.

## Every width, both modes

Mona Azar (31 pictures) walk: arrival, results, composed, the bottom, the drawer;
plus the name-only walk. `[x, y, w, h]`.

| | 1440 | 968 | 807 | 600 | 390 |
|---|---|---|---|---|---|
| field arrival | 64, 24px | 64, 24px | 64, 24px | 56, 17.5px | 56, 17.5px |
| faces | 31 in one row, 113 tall | same | same | one row, 92 | one row, 92 |
| card / drawer | 322 / 868 w560 | 28-368 / 396 w560 | 28-368 / 395 w400 | sheet | sheet |
| name-only Add | y 266 | y 301 | y 243 | fixed bar | fixed bar |
| under 44 on the stage | 3 quiet links (desktop) | 3 | 3 | 0 | 0 |
| overflow-x, every state | 0 | 0 | 0 | 0 | 0 |
| console errors | 1 | 1 | 1 | 1 | 1 |

Light measured identical geometry at every width. The one console error in
every run is Apollo's report of the guard's swallowed `ConfigurePlugin` (the
known rig line); page errors 0 everywhere.

## Performance

Cold loads of `/performers/new` at 1440, three runs each, marks from
navigation start (`pre-perf.js`, a MutationObserver from DOMContentLoaded):

| | navbar | Stash's form in the DOM | field focused | long tasks during load |
|---|---|---|---|---|
| this tree, owned | 523 / 462 / 1122 ms | 607 / 529 / 1257 | 624 / 546 / 1290 | 2 (211 ms) / 1 (79) / 3 (319) |
| this tree, switch off | 639 / 523 / 417 | 712 / 587 / 492 | n/a | 1 (100) / 1 (83) / 1 (99) |
| `d6ca0ae`, owned | 640 / 476 / 576 | 759 / 548 / 668 | 790 / 567 / 691 | 3 (265) / 1 (81) / 2 (205) |

The owned field is focused 17 to 33 ms after Stash's own form is in the DOM
(the page mounts from that form's ImageInput), so time to interactive is
Stash's create route plus one frame. The run-to-run spread (462 to 1122 for
the navbar alone) is the machine, not the page.

| after a search for "Mia Kay" (10 cards) | this tree | `d6ca0ae` |
|---|---|---|
| style recalc x30, empty stage | 68 / 62 / 65 ms | 122 / 99 / 70 |
| style recalc x30, 10 cards | 201 / 224 / 261 | 374 / 441 / 224 |
| style recalc x30, composed | 160 / 146 / 142 | 227 / 249 / 135 |
| long tasks while 10 cards draw | 0 / 0 / 0 | 1 (62) / 2 (170) / 0 |
| long tasks on composing | 1 (52) / 1 (67) / 1 (56) | 1 (86) / 1 (82) / 1 (55) |
| long tasks on choosing a picture | 0 | 0 |
| nodes: empty / 10 cards / composed | 662 / 1208 / 813 | 662 / 1207 / 812 |

The switch-off stage measures 158 to 226 ms for the same recalc (Stash's form
visible). Nothing this lane changed is expected to move recalc; the two trees
are within the run-to-run spread of each other.

Bundle (`pages-create/dist`): `refract-create.js` 101,304 to 111,492 bytes
(24,530 to 26,590 gzip), `refract-create.css` 44,731 to 53,053 (9,764 to 11,671
gzip). The stylesheet is built unminified by this bundle's config, comments
included; most of the CSS growth is the new rules' comments.

## Checks

- `tsc --noEmit` and `vite build` clean at every commit; `node --check
  refract.js` and `tools/lint/run.sh refract.js` exit 0; `create.css` braces
  balanced.
- The author's server UI config was not written (every `configure*` swallowed);
  no `ownCreatePage` key added by these runs.
- No React node moved or re-parented, no React text node rewritten, no new
  DOM-patched surface: every change is in this bundle's own components and its
  scoped CSS. The hand-back return changes the URL through Stash's router
  history, the supported door Stash's form reads.

## Overseer question: blank strip frames in `after-d1440-C-composed.jpg`

**Cause: the shot, not the scroller.** That frame was taken about 4s after
composing, while StashDB pictures were still downloading (they paint top down
or not at all until they arrive). Measured with `imgs.js` on both trees, every
strip `<img>`, `complete` and `naturalWidth`, 5s and 15s after composing, then
the row scrolled to its end and 5s more:

| tree, performer, width | visible frames with pixels at 5s | at 15s | off the visible edge, loaded after scrolling in | failed |
|---|---|---|---|---|
| this tree, Mona Azar (31), 1440 | 16 of 16 | 16 of 16 | 15 of 15 | 0 |
| this tree, Mona Azar, 390 | 5 of 5 | 5 of 5 | loaded as scrolled in | 0 |
| this tree, Tiffany Watson (17), 1440 | 16 of 16 | 16 of 16 | 1 of 1 | 0 |
| this tree, Tiffany Watson, 390 | 5 of 5 | 5 of 5 | loaded as scrolled in | 0 |
| `d6ca0ae`, Mona Azar, 1440 | 24 of 31 (7 pending) | 31 of 31 | (all on screen, wrapped) | 0 |
| `d6ca0ae`, Mona Azar, 390 | 7 of 7 | 7 of 7 | loaded as scrolled in | 0 |
| `d6ca0ae`, Tiffany Watson, 1440 | 11 of 17 (6 pending) | 17 of 17 | (all on screen) | 0 |
| `d6ca0ae`, Tiffany Watson, 390 | 7 of 7 | 7 of 7 | loaded as scrolled in | 0 |

`loading="lazy"` fires inside the overflow row: frames past the visible edge
load as they scroll in, and no StashDB URL failed. The old tree had the same
slow arrivals (7 and 6 frames pending at 5s); its review shot happened to be
taken later. `img-after-Mona-1440-t5.jpg`, `img-before-Mona-1440-t5.jpg`.

**What changed anyway** (6.22: absent, failed and resolving are three states,
and a frame that is on its way must not read as an empty tile):

- **On its way**: a slow glass sweep across the frame until the picture has
  pixels (a still, faintly lit tile under reduced motion). The picture is never
  hidden; it paints over the sweep as it arrives. `img2-d1440-t0.jpg` (taken at
  once after composing: the arriving pictures over the sweep).
- Building it found that a load event is not always seen (a picture already in
  the memory cache can finish before the frame listens): measured 9 frames with
  pixels still marked waiting at 5s. The frames are now also read directly
  (`complete` with pixels) every 700ms while any is waiting, then the check
  stops: 0 stuck at 5s.
- **Failed**: the frame keeps its slot, dashed like the absent plate, with "Did
  not load" centred in muted ink; when it is the chosen one the caption already
  says "It did not load here, so Stash may not be able to fetch it either."
  Forced with a link to `https://127.0.0.1:9/no-such-picture.jpg` through "+":
  1440 dark and 390 light. `img2-d1440-bad.jpg`, `img2-l390-bad.jpg`. (Chosen,
  the failed picture also leaves Stash's own card with its broken-image name
  text over the card's name; that is Stash's card, unchanged here.)

**The bar at 390.** The fixed "Add to library" bar above the dock is the Mint's
intent: board G3 draws "Add to library" above the dock over the composed
stage, and its spec row says "Phone: ... primary 48px above the dock". The page
keeps room for the bar at its end (`padding-bottom` the dock plus 110px), so the
bar passes over the details while scrolling and never hides the last line.

## Open

- **The theme's dock bypasses the router's leave prompt (needs the overseer:
  `refract.js`).** The dock (and five other refract.js navigations) go with
  `history.pushState(null, ...)` plus a synthetic `popstate`. React-router's
  Prompt still asks, but on Cancel it cannot put the URL back: at 390, a
  changed draft, dock "Performers", Cancel left the URL at `/performers` with the
  create page still mounted, and a second tap did nothing. Measured identical on
  `d6ca0ae`, so it predates this lane, and it hits Stash's own edit forms the
  same way. Candidate fix: navigate through a router-aware door (clicking
  Stash's own nav link for that path, or a history object the theme can reach),
  not raw `pushState`.
- The query-sourced pill slots on the preview (create-fix ledger) and the owned
  performer page's raw dates are unchanged; neither was in this lane's list.
- react-select menus at 0.9 alpha over the drawer, the theme's 28px end band,
  and the drawer's 26-field single column on a phone (create-mint ledger) are
  unchanged.
- Contrast of the two new text surfaces (name chips, the kept line) was not
  sampled from pixels; both use the tokens already measured on this page (body
  ink on `--fill-3` as the source button, `--roc-muted` as the status line,
  accent ink as the plate links).
- Default ON stays the author's decision, untouched.
