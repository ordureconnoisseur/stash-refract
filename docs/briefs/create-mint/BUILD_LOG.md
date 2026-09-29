# Build log: The Mint, rebuilt inside the owned create page

| | |
|---|---|
| Tree | `C:\Users\ethork\Projects\stash-refract-createmint`, branch `create-mint`, from `entity-pages` at `4c018ae` |
| Bundle | `pages-create/` (the owned create page, merged from `owned-create`) |
| Design authority | The Mint: `create-pages:docs/briefs/create-pages/the-mint.html`, its `BUILD_BRIEF.md`, `BUILD_LOG.md` (review and click-through passes) and `REVIEW.md`; then `DESIGN_SYSTEM.md` |
| Rig | probe copy on port 9255, `PROBE_LANE=create-mint`, substituting proxy (`subproxy.js`) on :9266 serving this tree's whole manifest over the auth proxy :9998; prescript = the shared `pre-all.js` (unedited copy) plus the owned-create lane's `performerCreate` body recorder and the setting seed |
| Deploys | none |

## 1. The ask

The author: "some bits in need of polish on the performer create page. I
thought we went for a comprehensive redesign anyways? current layout is
unrefined, not how refract should do it." The comprehensive redesign is The
Mint (2026-09-05). The owned-create lane rebuilt the page as Refract's own
React page (correctly: no DOM patching of Stash's form), but departed from
the Mint's composition: no stage, no drawer, look-then-take merged, ambient
wash dropped, and its composed state became a generic two-column form.

Guardrail from the author, relayed by the overseer while planning: build the
Mint's LOOK and FLOW only. None of its September mechanism returns: no
dressing Stash's scrape modal, no positioning Stash's form node, no proxy
clicks on Stash's Save / Set image / scraper menu, no fetch wrapping, no
styling of Stash's DOM beyond the one body class that hides the stock form.
The owned mechanism stays exactly as `owned-create` built it (the
`ImageInput` pass-through, the portal host, Refract's own GraphQL reads,
Refract's own `performerCreate` through Stash's `usePerformerCreate` hook).

Addition from the author, relayed mid-plan: upstream Stash will not add a
create-page patch point, so the `ImageInput` side door is permanent and must
fail visibly. (1) A self-check: on `/performers/new` with the switch on, if
the owned page has not mounted a few seconds after Stash's create form
appears, record `refract.ownCreatePage.unavailable` (with the Stash version)
in localStorage and leave Stash's form alone; clear it on the next mount.
(2) The settings row reads that record and shows the tag and group rows'
honest state ("Your Stash cannot hand this page over yet", checked and
disabled).

## 2. The plan (written before building)

### 2.1 What the Mint specified, per state, and what the owned build does

| State | The Mint (canvas board, spec table) | Owned build today (measured 1440 x 900, dark) |
|---|---|---|
| Empty arrival (A) | The stage is the page: one field, 64px, 24px/500, centred on the screen; hint names the source inside the field; one line of under-copy; two 44px exits (Other scrapers, Fill in by hand). No title, no toolbar. | Field 720 x 60 at y 249 (upper third, not centred), fs-xl; source menu in the field; under-copy; Fill in by hand and Use Stash's form. The page stops at y 866 and a lighter band shows below it (the page's min-height, not the screen's). Otherwise close to the Mint. |
| Results (B) | Field shrinks to 56px at the top; hint "10 on StashDB"; candidates as the cards they become, 200px 2:3, fan for 1 to 5 at plus or minus 4 degrees, grid for 6 or more, first ringed; caption data = name, disambiguation, birth year, country, image and alias counts; the last answer holds at 0.55 while a new one loads. | Field stays 720 x 60; status line under it; 10 cards 200 x 299 in a five-wide grid, first ringed; captions; stale hold at 0.55. Each card shows the stat strip with four pills, three of them "-" (rating, O count, scenes) on a performer that does not exist. |
| Look then take (B2a) | A click expands the card in place (230px, every image as 44px frames, aliases, details line, tags) and "Use this record" commits, because a pick was an irreversible write into Stash's formik. | Merged: a click composes; Back to search returns to the same answer with the same card ringed. |
| Zero (B2b) | Hatched absent-state plate, dashed rim, "Nobody called X on StashDB" at 18px/600, one line, primary "Add X by hand" 48px beside Other scrapers. | Dashed plate, no hatch, the line at 14px/600, primary "Add X by hand". |
| Duplicate plate | Under the field: accent tint .08, rim .3, "X is already in your library, N scenes. Open her page, This is a different X"; repeats on the card back after a pick. | On the stage and in the composed column, glass fill, accent only when the name clashes. Close to the Mint. |
| Composed (C) | The stage, not a form: no title. Left: the real card at 340px with the faces strip under it (58px frames, chosen ringed with a 14px glow, "+" to add, "2 of 5 from StashDB, or paste an image"). Right: the back, a 340px two-column read-out grid in the card back's vocabulary, every cell a 44px door into the drawer at that field; "Correct something"; one 48px accent primary "Add to library" and a ghost "Start over". An ambient wash sampled from the chosen face, 22 percent radial, chroma and lightness capped, 300ms crossfade, off in light and lite, none under reduced motion. | A generic two-column form: card 300 left; right a 620px column with an h2, a provenance line, a Summary / All fields pill, a bordered two-column table with an uppercase eyebrow on every cell, "None" and "Not set" printed for every empty field, tattoos and piercings dumped raw, "32DD-26-36, fake tits: Natural"; faces packed 5 x 3 under the card with a bare "x" frame and a "+" whose link and file panel opens below the fold; a sticky action bar floating over the fields with "Add to library" and a bordered "Add and start another" of nearly equal weight. No ambient. |
| Drawer (D) | "Correct something" or any read-out cell opens the form as a 560px panel from the right, near-opaque, the edit page's eyebrow grouping; head "Back to the card" and "changes show on the card as you type"; the footer carries Add to library and Start over while the stage's own actions hide; Escape closes; from a cell it arrives scrolled to that field with focus in it. Phone: a full-height sheet with the same footer. | No drawer: the form replaces the summary behind the pill. Gender is a native select with the browser's up/down arrows; Country (Stash's CountrySelect) sits in a third-width track and truncates "United State". |
| Fill in by hand | The drawer, with the typed name in Name and a blank card that fills as you type. | Composed with "All fields" on, focus in Name, a blank card. |
| Saving | The card holds "Adding <name>". | Same. |
| Phone (G) | Two-up cards; composed card 250px, faces beneath, read-outs under; the primary 48px above the dock; the drawer becomes the mobile sheet. | Two-up cards; composed card 250; fixed action bar above the dock; the form inline. |

### 2.2 The gap list

1. Composed is a generic form, not the Mint's stage (overseer item 1).
2. The back is a dense bordered table: an uppercase eyebrow on every cell,
   "None" for empty fields, tattoos and piercings unclamped, a raw field name
   in "fake tits: Natural" (item 2).
3. The action bar floats over the fields; Add to library does not read as
   the one primary (item 3).
4. The faces are a 5 x 3 grid; the link and file panel opens below the fold;
   the "no image" frame is a bare "x" (item 4).
5. Fields: gender shows native arrows; country truncates; the green check
   box beside a country select (item 5).
6. The card preview shows "-" pills for rating, O count and scenes (item 6).
7. Empty arrival not centred; the page's ground stops above the screen's
   bottom edge; zero plate without the hatch; no drawer; phone composed
   without the sheet (item 7).
8. No ambient wash.
9. The side door fails silently (the author's addition).

### 2.3 Decisions

- **The composed stage returns.** No title and no segmented pill. A centred
  pair, card and back, over the ambient wash, with the faces strip under the
  pair. The card is 340px (Mint). The back is the card's reverse: a panel of
  the card's own radius beside it, not a form column.
- **The back shows only what the record carries** (6.22 rule 1: an empty slot
  carrying a placeholder is noise). Anything missing is one click away in the
  drawer through "Correct something". Labels drop the uppercase eyebrow per
  cell: sentence case, `--fs-sm`, muted, above a `--fs-body` value, the label
  pattern the form itself uses; the eyebrow stays where it labels a group
  (the drawer's sections), which is what 6.13 reserves it for. Cells are
  separated by hairline rows only. Long lists get a budget from the layout
  (6.4): tattoos and piercings show their first two entries and "and N more",
  details clamp at three lines, links show four chips and "+N". Every
  composed string reads as words: measurements become "32DD-26-36, natural".
- **One primary.** "Add to library" is the only filled control on the stage
  (48px, accent recipe with the Mint's glow); "Add and start another" and
  "Back to search" become quiet text actions beside it. The actions sit in
  flow under the back, never over content. With the drawer open they live in
  the drawer's own footer, a flex row the form scrolls above, never over it.
- **The faces strip is one row under the pair, as wide as the stage** (up to
  1120px, the Mint's stage column), 58px frames, so fifteen fit one row at
  1440 and 1100; it wraps only where the stage is narrower. The chosen frame
  carries the accent ring, the Mint's glow and a check mark, and its number
  is in the caption. "No picture" leaves the strip and becomes a worded
  action in the caption; the "+" frame opens a small panel anchored ABOVE
  itself (link or file), never below the fold.
- **The drawer returns**, as Refract's own panel: the owned `DetailsForm` in
  a fixed 560px panel on the right, on the opaque composite surface, over a
  light scrim, "Back to the card" in its head and the actions in its foot.
  Escape and the scrim close it; opened from a cell it scrolls to that field
  and focuses it; focus returns to the cell on close; the stage behind it is
  `inert` while it is open. On a phone it is a full-height sheet.
- **Fields wear the Refract field recipe.** Refract's own selects get the
  theme's chevron instead of native arrows. Stash's embedded CountrySelect,
  DateInput and TagSelect are styled through this bundle's scoped CSS under
  `.refract-oc-host` only. Country moves to a half-width track. The green
  check box is measured before anything is decided (section 3).
- **The card preview shows only the stats the record has.** For a performer
  not yet in the library, rating, O count and scene count are not zero facts
  about her, they are the absence of a library; a "-" in three of four pills
  is the repeated placeholder 6.22 rule 1 forbids. The preview hides every
  empty stat pill (Stash's card marks them `stash-perf-empty`), so age shows
  when the record carries a birthdate and the strip is absent when it does
  not. Same on the candidate cards.
- **The ambient wash returns** as the Mint specified it, drawn by a Refract
  layer inside the owned host, sampled from the chosen frame on a 12 x 12
  canvas (crossOrigin; a tainted canvas skips silently), off in light mode
  and lite, no crossfade under reduced motion.
- **The side door reports itself** (the author's addition): a watcher in the
  bundle, a localStorage record, and the settings row reading it in the tag
  and group rows' recipe.
- **Kept departures** (each justified in section 6 with its measurement):
  look-then-take stays merged; the source menu stays in the field in place
  of the Mint's separate "Other scrapers" button; "Back to search" replaces
  "Start over"; "Add and start another" stays as a quiet action.
