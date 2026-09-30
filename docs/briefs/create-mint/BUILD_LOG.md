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

## 3. The green check box beside "Netherlands", measured

Not on the create page. Measured three ways:

- The owned form's country row (`#roc-f-country`, Stash's `CountrySelect`
  with `showFlag`) on a Netherlands record: a flag, the name, a clear
  control, a chevron, and no prepend of any kind (DOM dump in the lane's
  scratch). The author's screenshot has no flag and no clear control.
- Stash's source: `ScrapedCountryRow` (`ScrapeDialogRow.tsx`) renders
  `CountrySelect` with `showFlag={false}` and `isClearable={false}` inside an
  `InputGroup` whose `InputGroup.Prepend` is a `btn-secondary` holding a
  `faCheck` with `text-success` ("use the scraped value"). That dialog
  (`PerformerScrapeDialog`) opens only for an EXISTING performer:
  `PerformerEditPanel` applies a scrape straight into the form when
  `isNew` (0.31.1 tag and fork both, lines 430, 455, 477).
- Reproduced live: `/performers/710`, Edit, Scrape with, StashDB, first
  result, with the probe's own answers stubbed to country NL so the row is
  drawn. The "Scraped" column's country row is exactly the author's
  screenshot: prepend 40 x 38 at 818,134, fill `rgba(34,197,94,0.1)`, rim
  `rgba(34,197,94,0.32)`, radius `12px 0 0 12px` (the theme's scrape-diff
  recipe, `08_misc_mid.css` rule 4, green = keep the scraped value), and the
  select beside it with its OWN left radius, so the two read as a separate
  square and a separate field.

The cause of the "separate square": `08_misc_mid.css` rule 6 flattens the
left edge of whatever follows the prepend, and its two react-select lines
(`.input-group-prepend + .react-select__control`) never matched, because
react-select wraps the control in a container that is the real sibling.
Fixed in `08` by two selectors that reach the control through its
container (`ce85633`); re-measured: control radius `0 12px 12px 0`, one
field. The green accept tint is kept: it is the dialog's recipe for "keep
this value" against the red "keep the existing one". Shots:
`green-check-before-1440.jpg`, `green-check-after-1440.jpg`.

This is the one change outside the owned page, and it is theme CSS for a
Stash dialog the theme already dresses, not create-page mechanism.

## 4. What was built, and which Refract component draws each piece

Every piece is a React component in `pages-create/` rendered into the owned
host; nothing of Stash's is moved, restyled (beyond the stock-form hide) or
clicked by proxy. Stash components appear only where the owned form embeds
them as components (CountrySelect, DateInput, TagSelect, CustomFieldsInput)
and the live cards (PerformerCard).

| The Mint's piece | Drawn by |
|---|---|
| The stage (empty, results, zero, error, no source) | `Stage.tsx` (the owned lane's, restyled: arrival centred, results field 56px, hatched zero plate, one-band library plate) |
| Search, sources, library check | `data.ts` (Refract's own GraphQL through Stash's Apollo client), `SourceMenu` in `Stage.tsx` |
| Candidate cards | `Candidate` in `Stage.tsx`, Stash's `PerformerCard` through `LiveCard` (`parts.tsx`), inert |
| Library plate | `LibraryPlate` (`parts.tsx`), now `is-library`: sentence and links on one line, the why under it |
| Composed stage | `Composed` in `CreatePage.tsx`: `.roc-mint` (Back to search, plate, the pair, faces, hand-back line) |
| The live card | `LiveCard` (`parts.tsx`) at 340 (250 on a phone); empty stat pills hidden by `create.css` |
| The back | `Readouts.tsx` rewritten: `readoutLines()` builds only lines with values; `.roc-back-lines` |
| Faces strip | `Faces.tsx` rewritten: one row, chosen ring + glow + check + lift, worded caption, "Use no picture", "+" panel above the strip |
| Ambient wash | `Ambient` (`parts.tsx`): canvas sample, capped HSL, two crossfading layers |
| Drawer | `Drawer.tsx` (new): scrim, panel, head, scrolling body, foot; holds the owned `DetailsForm` |
| The form | `DetailsForm.tsx` (the owned lane's; country at two thirds, selects on the Refract chevron) |
| Add to library | `add()` in `CreatePage.tsx`: Refract's `performerCreate` through Stash's `usePerformerCreate` hook |
| Side-door report | `selfcheck.ts` (new) and `settings.ts` (record helpers); the settings row in `refract.js` |

Commits on `create-mint`: `a7bfaa1` plan; `5e95226` composed stage, back,
faces, drawer, ambient; `23d3fdf` settings row; the one-band plate and page
height; `e6730e7` phone strip, dock clearance; `ce85633` scrape dialog seam;
the stash ID chip contrast; `d733967` phone gap; `ea7f2bd` drawer focus
return; and the commit carrying this log.

## 5. The gap list, closed item by item

1. **The stage** (overseer item 1). No title, no segmented pill, no form
   column. At 1440 x 900: Back to search at the pair's left edge; the pair
   centred, card 340 x 509 at x 322, back 400 wide at x 718 with a 56px
   gutter; the faces strip 1120 wide under both; the ambient wash behind
   (measured `radial-gradient(55% 45% at 36% 52%, rgba(173,104,82,0.22) ...)`
   on "Mia Kay" frame 3, the previous layer fading at 0.3s; `display: none`
   in light).
2. **The back** (item 2). Only lines with values: on "Mia Mor" 10 lines, no
   "None", no "Not set". Labels sentence case at `--fs-sm`/500 muted over a
   `--fs-body` value; hairline rows, no rule down the middle. Tattoos and
   piercings count themselves in the label ("8 tattoos") and clamp to two
   lines, the whole text on the line's title; details clamp at three lines;
   links show the stash-box and three sites and "N more". Composed strings,
   seen on screen: "32DD-26-36, natural" (was "fake tits: Natural"),
   "Gender and country: Female, United States", "Height: 163 cm", "Hair and
   eyes: Black, Green", "Career: 2018 to present", "8 tattoos". By
   construction in `readoutLines()` (not met on a real record in these
   runs): the label follows what is present ("Height and weight", "Weight",
   "Hair", "Eyes"), "Penis: 15 cm, cut", "Breasts: Natural" without
   measurements, "Custom fields: 2 fields", "Auto tag: Ignored". No field
   name leaks into copy.
3. **One primary, nothing floating** (item 3). The actions are in flow under
   the back (Add to library 176 x 48 at 718,693, its bottom on the card's
   bottom edge at 741), never over content. "Add to library" is the only
   filled control, with the Mint's accent glow; "Add and start another" is a
   text action; Back to search moved to the top as navigation. With the
   drawer open the actions live in its foot (889,825), a flex row the form
   scrolls above. On a phone the bar is fixed above the dock on the opaque
   composite, one row (Add to library 206 x 48 and the text action).
4. **The faces** (item 4). One row, 58 x 87 frames: all 15 of "Mia Mor"
   plus "+" in one row at 1440 (strip 1120 wide) and at 1100 (1044). The
   chosen frame: accent rim, 14px glow, lifted 3px, a check mark, and the
   caption "Picture 3 of 9, from StashDB." with "Use no picture" as words.
   The "x" frame is gone. "+" opens a panel ABOVE the strip (link field, Use
   link, Choose a file, "or paste an image anywhere on the page"), closed by
   a click outside or Escape. On a phone the strip scrolls sideways and keeps
   the chosen frame in view (see 6, the tap that added the performer).
5. **Fields** (item 5). Refract's selects (gender, circumcised, stash-box)
   draw the theme's chevron (`appearance: none`, a mode partner for light).
   Country is two thirds of the drawer (336px): "United States of America"
   whole, with flag, clear and chevron. Stash's embedded controls wear the
   field recipe from `create.css` under `.refract-oc-host` (40px, fill-2,
   glass rim, house focus ring; DateInput's calendar button joined to its
   field). The green check: section 3.
6. **The card's pills** (item 6). Decision: the preview shows only the stats
   the record carries. For a performer not in the library, rating, O count
   and scenes are not facts about her but the absence of a library, and three
   "-" pills out of four are the repeated placeholder 6.22 rule 1 forbids.
   Every `stash-perf-empty` pill is hidden (the theme's own (0,4,1)
   `!important` layout is cleared by class, measured), the strip with them
   when nothing is left; so the card shows Age when the record has a
   birthdate. Same on every candidate card.
7. **Every state** (item 7). Empty arrival: the field centred a little above
   the middle (y 317 at 1440 x 900), no scroll (document 900). The lighter
   band under short pages is the theme's: `<html>` pinned to `--bg-1` and a
   28px margin collapsing out of `<body>`; the page now stops where that band
   starts instead of 34px above it and never scrolls an empty stage (ledger).
   Results: field 56px at the top, one-band plate (75px, was 124), cards with
   only their real stats. Zero: the Mint's hatched absent plate, the line at
   `--fs-lg`, a 48px primary. Duplicate: the plate on the stage and above the
   pair. Fill in by hand: the drawer opens with the typed name in Name,
   focused, over a blank card. Phone: two-up cards with an 18px gap; composed
   card 250, strip, back, bar above the dock; the drawer a full-height sheet
   above the dock.
8. **Ambient**: restored (item 1 above).
9. **The side door reports itself**: section 7.

## 6. Mint departures kept, and why

- **Look-then-take stays one pick.** The Mint split them because a pick was
  an irreversible write into Stash's formik and a wrong one cost a reload
  plus a browser confirm (review 2.3). The owned page holds the draft in its
  own state: "Back to search" (`backToSearch`) only changes the phase, the
  answer is still in state, and the suite measures the round trip: from the
  composed state, Back to search, a new query, zero plate, all with the
  page's single console error and no reload. Splitting again would add a
  click to every add (the Mint's own count: card, Use this record, Add = 3;
  here card, Add = 2) to guard against a cost that no longer exists; the
  composed state IS the look, one click back from the line-up.
- **The source menu stays inside the field** instead of a separate "Other
  scrapers" button: the Mint's button proxied Stash's scraper dropdown,
  which the guardrail rules out, and one menu lists every stash-box (4 here)
  and every name-capable scraper.
- **"Back to search" instead of "Start over".** Start over was a reload
  because formik could not be reset; here the stage keeps the answer.
- **"Add and start another" stays**, as a quiet text action. The Mint gated
  it on a name-input spike that the owned page does not need.
- **The faces strip runs under the pair, not under the card.** Under a 340px
  card 58px frames fit five in a row; "Mia Mor" carries fifteen, which is the
  5 x 3 block the overseer flagged. Under the pair the strip holds sixteen.
- **The drawer floats inset 12px** below the navbar, with the navbar's inset
  and radius, rather than flush to the screen edge; it is Refract's floating
  chrome (6.3, 6.18). On the dock's widths it stops above the dock (at 900
  the dock covered its Add to library before, measured).
- **Per-line eyebrows became sentence-case labels** (item 2 asked for it;
  6.13 keeps the eyebrow for group headings, which the drawer uses).
- **On a phone the strip scrolls sideways.** Measured before the change: the
  wrapped strip ran three rows deep under the fixed bar, and the suite's tap
  on "+" at y 716 landed on the bar and fired two `performerCreate` calls
  (swallowed by the guard; two extra Apollo errors in the run). One row, the
  platform's filmstrip idiom, sits clear of the bar.

## 7. The side door

`selfcheck.ts` watches only while `/performers/new` is open and the switch is
on: once `#performer-page.new-view` is present and no
`#performer-page.new-view > .refract-oc-host` has appeared within 4 s, it
writes `refract.ownCreatePage.unavailable` = `{"stash": <version from the
server's version query>, "at": <ISO time>}` and leaves Stash's form alone. The
host clears the record when it mounts. `refract.js` (14 added lines, 2
changed) reads the key in the settings panel and draws the row as the tag and
group rows do: checked, disabled, "Your Stash cannot hand this page over
yet", and a help line saying what happened. The key is per browser, not in
the sync list.

Proof, one run, one browser (`door2.json`, a prescript that drops every
`ImageInput` registration only while `refract.test.dropImageInput` is "1"):

| step | measured |
|---|---|
| door shut, `/performers/new` | dropped 1, hosts 0, body class off, Stash's form present with Scrape with, Set image and Save (both toolbars); typing "Door Probe" into Stash's Name through the value setter left Save enabled; record `{"stash":"v0.31.1","at":"2026-09-29T10:46:49.614Z"}` |
| settings, row `plugin-refract-own-create-page` | disabled true, checked true, class `refract-setting-inert`, text "Your Stash did not hand the page ... comes back by itself when the page does." and "Your Stash cannot hand this page over yet" |
| door open, `/performers/new` | dropped 0, hosts 1, owned, record null |
| settings | disabled false, checked true, the normal help |

Shots: `door-shut-create-1440.jpg`, `door-shut-settings-1440.jpg`,
`door-open-settings-1440.jpg`.

## 8. Proof

**The payload** (the author's Stash, write guard on; the prescript segment
records every `performerCreate` body in full). Real clicks: search "Mia Mor",
first card, the second frame, Correct something, Disambiguation typed "Mint
probe", Add to library in the drawer's foot. One `performerCreate`, input:
name "Mia Mor", disambiguation "Mint probe", birthdate 1999-12-15, country
US, ethnicity, hair, eyes, measurements, fake tits, tattoos, piercings,
career start 2018, gender FEMALE, height 163, three aliases, ten links, the
StashDB stash ID `fdd0fd98-1933-40b7-91e5-a1250b254737`, and
`image: "https://stashdb.org/images/b1d8a949-e5f7-4e7d-b9f7-0fb604b1f33f"`,
which is the second frame's `src` read before the click (the first is
`a97aa399-...`). The guard's empty answer drew "Stash did not confirm the new
performer, so nothing was added. Try again." in the foot. Shots
`proof-drawer-1440.jpg`, `proof-after-1440.jpg`.

**Page errors**: every run in sections 5, 7 and 8 reports exactly one
`window.__consoleErrors` entry, Apollo's report of the guard's swallowed
`ConfigurePlugin` (known, not this lane's). Horizontal overflow 0 in every
state at every width.

**`ImageInput` inertness** re-run on the four edit surfaces, with this tree
and with every `ImageInput` registration dropped, real Edit clicks, markup
around every image button hashed, Set image opened:

| surface | hash with / without | hosts | Set image popover | console errors with / without |
|---|---|---|---|---|
| performer 710 | `44162d53` / `44162d53` (as owned-create) | 0 | From file, From URL, From clipboard, file input | 1 / 1 |
| scene 16332 Edit tab | `4d46cd05` / `4d46cd05` | 0 | same | 3 / 3 (two are `stashUserscriptLibrary`'s "findScene.performers is not iterable", identical without the bundle) |
| studio 442 | `85c0c903` / `85c0c903` (as owned-create) | 0 | same | 1 / 1 |
| tag 350 | `85c0c903` / `85c0c903` (as owned-create) | 0 | same | 1 / 1 |

The scene hash differs from owned-create's `f66fcf05`; it is equal with and
without this bundle, which is the claim.

**Keyboard**: a line opens the drawer with focus in its field (Born:
`#roc-f-birthdate` DateInput); Tab stays inside the drawer (the stage is
`inert`); Escape closes it and focus returns to the Born line
(`ea7f2bd`; before it, focus fell to `<body>` because the form's own focus
effect ran before the drawer recorded its opener).

**Contrast from rendered pixels**, 1440, floor 4.5, dark / light: status
5.66 / 6.89; plate line 10.88 / 14.77; plate note 4.95 / 6.51; plate links
4.86 / 10.01; candidate caption 14.82 / 12.43, counts 5.82 / 5.43; source
button 5.05 / 6.02; Back to search 5.77 / 6.85; back label 5.64 / 6.93; back
value 12.03 / 8.19; site chip 10.40 / 11.53; "N more" chip 4.75 / 5.21;
stash ID chip 4.38 / 9.77 before the fix (dark below the floor: accent ink
on the chip fill), 5.22 dark on the bare panel after; Correct something 7.20 / 11.25,
its note 6.13 / 6.60; Add to library 6.73 / 10.03; Add and start another
7.58 / 11.25; faces caption 16.95 / 16.61, its muted part 6.27 / 6.93.

**Build**: `tsc --noEmit` and `vite build` clean at every commit;
`node --check refract.js` and `tools/lint/run.sh refract.js` exit 0; braces
and comments balanced in `08_misc_mid.css` (1151/1151, 559/559) and
`create.css`.

## 9. Every state, every width, both modes

One walk per width and mode (`run-suite.sh`, real clicks, real StashDB
answers from the author's Stash, the lane proxy serving this tree): A empty
arrival, B results for "Mia Kay" (with the library plate), C pick the first
card, D choose the third picture, E open "+", F a line opens the drawer, G a
name StashDB does not know, H add it by hand. Geometry `[x, y, w, h]`, dark;
light measured identical at every step (same tree, same record).

| | 1440 x 900 | 1100 x 900 | 900 x 900 (dock drawn) | 390 x 844 (emulated phone) |
|---|---|---|---|---|
| A field | 360,317 720 x 60, focused, document 900 (no scroll) | 190,317 | 90,253 | 28,16 334 x 56 |
| B | field 56px at y 97; plate 720 x 75 | same | same | plate 334 x 118; two-up cards 171px, 18px gap |
| C card / back | 322,232 340 x 509 / 718,232 400 x 392 | 152 / 548 | 64 / 436 | card 250 x 374 at 70,202 |
| C Add to library | 718,693 176 x 48 (bottom on the card's bottom) | 548,693 | 436,670 | fixed bar, 206 x 48 at y 696 |
| C faces | 1120 wide at y 769, 58 x 87, chosen ringed | 1044 | 844 | one row 48 x 72, scrolls sideways |
| D | chosen moves to frame 3, card image follows | same | same | same |
| F drawer | 868,71 560 x 817, focus in Birthdate | 528,71 | 328,72 560 x 735 (stops above the dock) | sheet 8,8 374 x 747 above the dock |
| G | hatched plate 720 x 166 | same | same | 334 x 230 |
| H | drawer open, focus in Name holding the typed text | same | same | same |
| overflow-x / console errors | 0 / 1 in every step | 0 / 1 | 0 / 1 | 0 / 1 |

Shots: `shots/<d|l><width>-<a..h>-<state>.jpg` (64 frames), plus
`before-*.jpg` (the owned build as the overseer saw it),
`green-check-*.jpg`, `door-*.jpg`, `proof-*.jpg`. JPEG for the repo; every
pixel measurement was taken on the lossless PNGs in the lane's scratch.

## 10. Self-review

**Pass 1** (first full frames at 1440, then 1100, 900, 390), against the
Mint canvas boards and the overseer's list; each fixed and re-shot:

- Empty stat pills still drawn: the theme lays them out at (0,4,1)
  `!important`, my rule was (0,4,0). Raised by class; measured gone.
- The back ran 540px tall (tattoos and piercings as wide lines, "and 6 more"
  wrapping), pushing the faces below the fold. Gender and country merged (the
  Mint's cell), marks became counted, clamped half-width lines, links three
  chips: 392px.
- "Back to search" wrapped under the actions: moved above the pair as
  navigation.
- Library plate 124px (line, a 44px link row, note): now one band, 75px.
- The empty stage sat high and a lighter band showed under every short
  state: centred, and the page stops where the theme's end band starts.
- "Use link" broke onto two lines in the add panel: buttons keep one line.
- 900: the card overflowed a 300px track into the back, the drawer's foot
  and the faces sat under the dock; fixed (card keeps 340, drawer and page
  clear the dock).
- 390: the fixed bar covered the wrapped faces and a tap on "+" added the
  performer (two guard-swallowed `performerCreate`s): the strip is one row
  that scrolls sideways, the bar one row.
- Contrast: the stash ID chip at 4.38 dark: the chip sits on the panel now.

**Pass 2** (the full walk above, all eight width and mode pairs): two more
found and fixed, the rest checked against the canvas and left as built.

- Escape closed the drawer but focus fell to `<body>`: the opener is now
  read while rendering; measured back on the Born line.
- Phone two-up candidates touched: 18px gap.
- Checked and kept: card and back top-aligned with the Add button's bottom
  on the card's bottom edge at 1100 and 1440; the strip holds all fifteen
  "Mia Mor" frames in one row at 1440 and 1100; the drawer never covers the
  card at 1100 and above (card right edge 492 against the drawer at 528);
  light mode drops the wash and keeps the chevrons legible; the sheet at 390
  keeps its actions above the dock.

## 11. Ledger (left open)

- **The theme's end band.** `<html>` is pinned to `--bg-1` and a 28px
  margin collapses out of `<body>`, so every Refract page ends on a 28px
  band lighter than the field. This page now ends where the band starts;
  the band itself is the foundations lane's (06 / 01, `<html>` pin).
- **react-select menus are 0.9 alpha with no blur** theme-wide
  (`08_misc_mid.css` 2332), so fields show through an open country or tag
  menu in the drawer. The owned page does not restyle the portal (it lives
  outside the owned root); a theme-wide question.
- **The ImageInput door is permanent.** The self-check reports a shut door;
  it cannot open it. If a Stash release stops rendering `ImageInput` on the
  create form, the page falls back to Stash's form and says so in settings.
- **The drawer's form is long on a phone** (26 fields, one column): a
  section index at the sheet's head is a candidate.
- **Candidate cards at 20+ results** were not measured for style recalc
  (inherits the owned-create ledger row).
- **Look-then-take**: kept merged (section 6). If the author wants the
  Mint's expanded look back, it is a panel in `Stage.tsx`; nothing else
  depends on the split.
- Real create on a throwaway: CLOSED by create-fix (its build log, 5). Pills (item 6): reversed by create-fix 1 to the theme's strip rule.
- Not re-run this lane: the real create on a throwaway instance (owned-create
  proved stored bytes = chosen frame on `d4ecee1`; this lane's payload is the
  same `toCreateInput` with the same image field, captured above), "Add and
  start another" end to end, tag creation.
