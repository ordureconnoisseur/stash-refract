# Build log: the owned performer create page (`/performers/new`)

| | |
|---|---|
| Tree | `C:\Users\ethork\Projects\stash-refract-ownedcreate`, branch `owned-create`, from `entity-pages` at `8f630f7` |
| Bundle | `pages-create/` (Vite + TypeScript, es2022 IIFE, `dist/` committed), listed in `refract.yml` after `pages-studio` and in the sync workflow's bundle loop |
| Setting | `refract.ownCreatePage`, default ON (`refractOwnedSurfaceOn`), row "New performer page" in "Pages and lists Refract draws", in `REFRACT_SYNC_KEYS` |
| refract.js | 29 added lines: the key, the reader, the settings state, the toggle, the row. Nothing else. |
| Stash | the author's 0.31.1 through the auth proxy (:9998); one throwaway 0.31.1 instance on :9993 for the real create |
| Rig | probe copy on port 9252, lane proxy on :9264 serving this tree's whole manifest (the multiview lane's `mvproxy.js`, copied), prescript = the shared `pre-all.js` (re-copied after the overseer rebuilt it at 11:10) plus this lane's segment that records every `performerCreate` body in full |
| Deploys | none to `C:\Users\ethork\.stash\plugins\refract\`; the throwaway instance's own plugins dir only |

Commits: `7c09404` bundle, mechanism, setting row, manifest; `35b194c` house focus
ring, sticky action bar, page fills the screen; `29ab27d` empty card ground, date
inputs keep their picker inline; `8bc8100` phone action bar fixed above the dock,
focused fields clear the bar; `d5f3bf8` chosen-frame mark, library check without a
source, one by-hand offer per state; `2ed1cbd` host first by flex order; `d4ecee1`
plate links wear the accent ink; the commit carrying this log.

---

## 1. The mechanism, with its evidence

**There is no create component to patch, and a plugin route loses.** Measured on
the live 0.31.1 app through this lane's proxy (`pre-routetest.js`): a
`PluginApi.register.route("/performers/new", ...)` registered (no error) and its
component rendered **0 times**, both on a direct load and after an in-app click on
the list's New link; `#performer-page.new-view` (Stash's `PerformerCreate`) was on
screen both times. `PluginApi.components` (113 names) has no `PerformerCreate` and
no `PerformerEditPanel`.

**`ImageInput` is the door.** Stash's `PerformerEditPanel` renders it in
`renderButtons`, which runs twice on the create page (toolbar above the form and
below it). A pass-through `instead` counted **8 calls** on a direct load and 4
after in-app navigation, all on `/performers/new`, and 0 on `/performers`.

**How the page mounts** (`pages-create/src/index.tsx`):

- The override always calls `next(...args)` inline and returns Stash's own output.
  That is exactly what `PatchFunction` does with no plugin registered, so Stash's
  hooks sit in the same fiber in the same order on every route. Only on
  `/performers/new`, with `isEditing` and `onImageURL` present and the setting on,
  it returns a Fragment of Stash's output plus one element of ours, `CreateHost`.
- The two hosts claim from an effect (never during render); the first to commit
  draws, the other renders null, and a survivor claims if the owner unmounts.
  Measured `hosts: 1` on every run.
- The owner appends one `div.refract-oc-host` to `#performer-page.new-view` and
  portals the page into it (the studio page's `StudioDetailsPanel` pattern), so it
  sits inside Stash's router, Apollo, intl, configuration and toast providers.
  The host is placed first by `order: -1`; nothing of Stash's is moved.
- While the page is owned the body carries `refract-owned-create`, and one CSS rule
  hides the row's other children (`display: none`, no node moves, no text
  rewrites). Stash's form stays mounted and pristine, so its unsaved-changes
  `Prompt` never fires and its `s s` hotkey stays idle. Its document-level paste
  listener is pre-empted by ours (window, capture phase) while composing, so a
  pasted image never dirties Stash's hidden form.
- The page does its own work through Stash's Apollo client and Stash's own
  documents: `ScrapeSinglePerformer` with `stash_box_endpoint` (what
  `stashBoxPerformerQuery` sends) or `scraper_id`, a second
  `ScrapeSinglePerformer` with `performer_input` for a site scraper's chosen
  result (what `PerformerEditPanel.onScrapePerformer` does), `ScrapePerformerURL`
  for a pasted link, one small `findPerformers` (name EQUALS or alias EQUALS) for
  the library check, `ListPerformerScrapers` and the configured stash-boxes, and
  `performerCreate` through `StashService.usePerformerCreate` (Stash's own hook,
  so its cache eviction runs and the lists update). Then it pushes
  `/performers/<new id>`, where the owned performer page takes over.
- "Use Stash's form" drops the body class; a "Use Refract's create page" link
  (in our host, first in the row) brings the page back. Leaving the route forgets
  the hand-back (`stash:location`).
- Setting off (`refract.ownCreatePage` = "0"): measured `hosts: 0`, no body class,
  Stash's two toolbars and form visible with every button (Scrape with, Set image,
  Clear Image, Save split) - the page is Stash's plus the theme, as before.

In-app navigation, measured: list, New link, owned (`hosts 1`); Back, not owned
(`hosts 0`); Forward, owned again. Zero page errors.

## 2. The design: what came from The Mint, what changed

Kept from The Mint (`create-pages:docs/briefs/create-pages/the-mint.html`, its
brief, build log and review):

- The stage: one big field that searches on arrival (`?q=` searches at once) and
  as you pause (500ms, like Stash's modal), Enter searches now, and a status line
  that says what is happening ("Searching StashDB", "10 results on StashDB").
- Candidates drawn as the cards they would become: here Stash's own
  `PerformerCard`, fed a synthetic performer, so the theme decorates it in
  whatever card style the author runs (playing card in the author's case). Fan
  for one to five results (plus or minus 4 degrees, ends lifted), a plain grid for
  six or more, two-up on a phone. A caption under each card carries what tells
  same-name records apart: disambiguation, birth year and country, image and
  alias counts. While a new search loads, the last answer holds at 0.55 (6.22).
- The library plate: "X is already in your library, N scenes. Open her page",
  pronoun from the local record's gender, "This is a different X" (opens the form
  at Disambiguation) with "Stash saves a second performer with the same name only
  when it has a disambiguation", "Matched by alias" for an alias hit, "N more with
  this name". Shown under the field on the stage and on the composed card, where
  it follows the draft's name.
- The composed stage: the live card, the faces strip under it, the record as
  read-outs where every cell opens the form at that field with focus in it, and
  one primary, "Add to library".
- The empty, zero and error states in The Mint's words (6.22): "Nobody called X on
  StashDB" with "Add X by hand"; "StashDB did not answer. <reason>. Try again, or
  fill the performer in by hand."; no endpoint: "No stash-box or performer scraper
  is set up. Add a stash-box under Settings, Metadata providers, or fill the
  performer in by hand."

Changed, because the page now owns its state (none of these were possible while
Stash's formik held it):

- **Look and take became one pick.** The Mint split them because a pick was an
  irreversible write into Stash's form. Here a pick is React state: picking
  composes, "Back to search" returns to the same answer with the same card ringed
  and focused, and picking another replaces the draft. Review 2.3's cost is gone.
- **No drawer.** The right column switches between "Summary" (read-outs) and "All
  fields" (the form), a floating segmented pill (6.23). No overlay, no stacking
  order, no focus trap, and the card stays live beside the form.
- **The image is chosen before anything is saved.** Every image the record
  carries is a frame; the chosen one is ringed and carries a check mark (so it
  reads apart from a keyboard focus ring); "No image" is a frame of its own; "+"
  opens an inline panel for a link or a file; a pasted image is added and chosen.
  Stash's own flow writes the first image and makes choosing another a second
  scrape from the new performer's page (The Mint's review counted 12 clicks and two
  writes); here it is card, frame, Add: three clicks, one write.
- **Sources are one menu in the field.** Every stash-box, then every performer
  scraper that supports a name search, then "Reload scrapers". A pasted link is
  read with `ScrapePerformerURL` instead of searched.
- **"Add and start another"** exists now (The Mint had to leave Save and New out
  until a spike passed): it creates, toasts, and resets the stage in place.
- **No ambient colour wash.** The one bold thing is the card and its ringed face;
  a room tinted by the chosen photo would out-saturate the chrome rule (P1) and
  review 2.13 had doubts. Not carried over.
- **"Use Stash's form" is a first-class link**, on the stage and under the composed
  actions ("starts empty; nothing here is carried over").

The form ("All fields") has every field Stash's create form offers, in the edit
page's grouping (Identity, Appearance, Marks and notes, Career, Links and
identifiers, Tags, Options, Custom fields): name, disambiguation, aliases, gender,
birthdate, death date, country, ethnicity, hair and eye colour, height, weight,
penis length, circumcised, measurements, fake tits, tattoos, piercings, details,
career start and end, links, stash IDs (endpoint and ID rows, filled from the
picked record), tags, ignore auto tag, custom fields. Stash's own `CountrySelect`,
`DateInput`, `TagSelect` (creatable, as in Stash's form) and `CustomFieldsInput`
render inside it. Tags the record carries that the library lacks are listed as
add-chips ("3 tags from StashDB are not in your library. Add any you want as a new
tag; the rest are left out.") that call Stash's `useTagCreate`. Validation runs
before any write: a missing name, a malformed date, a non-number height or weight,
a duplicate link; the form opens at the first problem with focus in it, and
nothing is sent (measured: 0 bodies).

## 3. Proof

All runs dark and light, at 1440 x 900, 900 x 900 and 390 x 844 (390 through
`PROBE_RESIZE`, so it is emulated as a mobile device), real input (CDP clicks,
real key presses), the lane proxy serving this tree, real StashDB answers from
the author's Stash (reads). Tree fingerprint printed per run
(`pages-create/dist` at the time of each run). One walk per size and mode:
A empty arrival, B results for "Mia Kay", C pick the first card, D choose the
second image, E click the Born cell, F Back to search, G a name with no StashDB
match, H Add it by hand.

| state | 1440 dark | 900 dark | 390 dark | 1440 light | 900 light | 390 light |
|---|---|---|---|---|---|---|
| A field | 360,249 720 x 60, focused | 90,226 720 x 60 | 28,44 334 x 56 | as dark | as dark | as dark |
| B | 10 cards, first 200 x 299, ring on 1, plate "Mia Kay is already in your library, 2 scenes" | 10 cards | two-up 173 x 259 | 10 | 10 | 10 |
| C card | 300 x 449 at 236,97, 9 faces, chosen 0, clash plate with "This is a different Mia Kay" | 300 x 449 | 250 x 374 | same | same | same |
| D | chosen 1, card image = frame 2, caption "2 of 9 from StashDB" | same | same | same | same | same |
| E | "All fields", focus in Birthdate (Stash's DateInput) | same | same | same | same | same |
| F | back on the 10 results, focus on card 1 ("Use Mia Kay, b. 2000, United States, 9 images, 1 alias") | same | same | same | same | same |
| G | zero plate, exits no longer repeat "Fill in by hand" | same | same | same | same | same |
| H | "New performer", focus in Name holding the typed text, blank card ground | same | same (name at y 255, clear of the bar) | same | same | same |
| action bar | sticky, 604,818 620 x 70 | 416,737 (above the dock) | fixed 12,638 366 x 117, bottom 755, dock top 763 | same | same | same |
| horizontal overflow | 0 in every state | 0 | 0 | 0 | 0 | 0 |
| page errors | 0 | 0 | 0 | 0 | 0 | 0 |

The one console error in every run is Apollo's report of the write guard
answering `ConfigurePlugin` with an empty `{"data":{}}`; it is present with the
setting off and with this bundle's registration dropped, so it is the rig's.

Shots: `shots/d1440-*.jpg`, `d900-*`, `d390-*`, `l1440-*`, `l900-*`, `l390-*`
(converted to JPEG for the repo; every pixel measurement below was taken on the
lossless PNGs in the lane's scratch).

Two defects the walk found and fixed on the way: the action bar was below the
fold at 1440 x 900 on a long record (now sticky); on a phone the theme makes
`<body>` `overflow-x: hidden`, which makes body the scroll container sticky
measures against while the document scrolls, so the sticky bar never engaged
(measured: `bottom: 93px` computed, bar at its flow position, under the dock). On
a phone it is now fixed above the dock with room kept at the end of the page. At
900 the theme's dock is drawn too; the bar sits above it by
`--refract-dock-footprint`.

**Keyboard.** Real keys:

| walk | result |
|---|---|
| field, ArrowDown, ArrowRight, ArrowRight, Enter | third card picked ("Kay Kay"), composed, focus on the heading |
| field, Tab, Enter, ArrowDown, ArrowDown, Escape | source button, menu opens with focus on StashDB, ThePornDB, fansDB, Escape closes it and focus returns to the source button |
| on face 1: Tab, Tab, Space | face 3 chosen, card image = face 3's URL, caption "3 of 15 from StashDB" |
| candidates | roving tab stop (one card tabbable), arrows, Home, End, Escape back to the field |

Keyboard focus wears the house ring (09_buttons.css); the search field's frame
carries its focus instead (the ring is suppressed on the bare input inside), and
read-out cells take the ring inset because the grid clips.

**Error and empty states** (6.22), each measured:

| state | how forced | shown |
|---|---|---|
| empty | arrival with no name | the field, "Searches StashDB and your library as you type. Paste a link to read it with a scraper.", Fill in by hand, Use Stash's form |
| zero | a name StashDB does not know | dashed plate, "Nobody called ... on StashDB.", primary "Add ... by hand" |
| failed | every `ScrapeSinglePerformer` rejected in the probe browser (`stub-error.js`) | `role=alert` plate "StashDB did not answer. Failed to fetch. Try again, or fill the performer in by hand.", Try again, Fill in by hand |
| no source | every GraphQL response in the probe browser had `stashBoxes` and `listScrapers` emptied (`stub-nosource.js`) | no source menu, plate "No stash-box or performer scraper is set up..." with Fill in by hand |
| image did not load | a frame's `onError` | the frame says "Did not load", and the caption warns when it is the chosen one |
| save refused | the write guard's empty answer | "Stash did not confirm the new performer, so nothing was added. Try again." in the bar, `role=alert` |

Shots: `state-error-1440.jpg`, `state-error-390-light.jpg`,
`state-nosource-1440.jpg`, `validate-1440.jpg`.

**Contrast from rendered pixels**, 1440, stage and composed, dark / light, floor
4.5 (lowest per element): status line 5.66 / 6.89; plate text 11.40 / 14.81; plate
note 5.09 / 6.53; plate links 5.08 / 10.01 (they measured as body ink, 224,224,224,
until `d4ecee1`: the theme's page-wide link rule is 0,5,2); candidate caption 15.17
/ 12.86, its counts 5.82 / 5.43; source button 5.37 / 6.32; heading 16.11 / 15.15;
read-out eyebrow 5.65 / 6.93, value 12.80 / 9.69, empty value 5.10 / 6.67; stash ID
chip 5.29 / 9.77; faces caption 16.95 / 16.61; Add to library 4.96 / 10.03; Back to
search 5.58 / 11.25. No text element below 4.5.

### The image choice, the payload (on the author's Stash, guard on)

The write guard swallows every mutation on the author's Stash; this lane's
prescript segment records each `performerCreate` body in full first.

- Pick "Mia Mor" (15 images), choose the second frame, Add: one `PerformerCreate`
  whose input carries `image: "https://stashdb.org/images/b1d8a949-e5f7-4e7d-b9f7-0fb604b1f33f"`
  (the second frame; the first is `a97aa399-...`), the chosen fields (name,
  birthdate, country, ethnicity, hair, eyes, measurements, fake tits, tattoos,
  piercings, career start, gender, height, three aliases, ten links) and the
  StashDB stash ID `fdd0fd98-1933-40b7-91e5-a1250b254737`. Empty fields are left
  out of the payload.
- A link: "+", an `ftp://` link is refused ("Paste a link that starts with http://
  or https://."), then `http://.../performer/710/image` is added and chosen
  ("Your link", card image = that link).
- A file: a 268-byte PNG made in the page, set on the file input: added and chosen
  ("Your file"), card image a `data:image/png;base64,...`; Add sends
  `image` = that data URL, 382 characters (268 bytes base64 plus the prefix), the
  same shape Stash's own ImageInput sends.
- A custom field typed into Stash's own `CustomFieldsInput` arrives as
  `custom_fields: { "probe_field": "probe value" }`.

Shots: `img-link.jpg`, `img-file.jpg`, `img-custom.jpg`.

### The one real create (throwaway instance)

The four development instances the brief names (:9992, :9994, :9995, :9996, under
`scratchpad\<studio-lane|tag-lane|group-lane|kb>\fixture\`) do not exist on this
machine any more: neither the folders nor `stash-dev.exe` were found anywhere
under the user profile or the temp tree. So this lane made its own disposable
instance instead: a copy of the author's 0.31.1 release binary
(`scratchpad\create\devstash\stash-dev-0311.exe`), its own `config.yml`, its own
empty database, generated, cache and blobs folders, its own plugins folder, on
**:9993**. Nothing in it points at the author's config or database. This lane's
committed tree (`d4ecee1`, `git archive`) was deployed to that instance's plugins
folder only.

That instance has no stash-box configured and was given no key. So, as the brief
allows, the probe browser was stubbed: its configuration answers were given one
stash-box (StashDB), and `ScrapeSinglePerformer` was answered with a real StashDB
answer for "Mia Mor" captured a moment earlier from the author's Stash (a read),
with tag `stored_id`s cleared because they name the author's tags. No write guard
on this run.

- Search "Mia Mor": 10 results on "StashDB" (stub hit once). Pick the first,
  choose frame 2 of 15 (`b1d8a949-...`), Add to library.
- One `performerCreate`, image `https://stashdb.org/images/b1d8a949-e5f7-4e7d-b9f7-0fb604b1f33f`.
  Stash navigated to `/performers/1/scenes`, the owned performer page took over,
  toast "Added Mia Mor to your library". Zero page errors, zero console errors.
- The server: `findPerformers` count 1, id 1, "Mia Mor", FEMALE, US, 1999-12-15,
  163 cm, aliases Gia, Mia K, Mia Kay, ten links, stash ID
  `fdd0fd98-1933-40b7-91e5-a1250b254737` on `https://stashdb.org/graphql`.
- **Stored bytes**: `/performer/1/image` = 120758 bytes, sha256
  `095ff4c8137aeb7cfe1588e7533a0d84151c8d52fc0ee2786b43f3ccb52c2460`. The chosen
  frame fetched independently from stashdb.org: 120758 bytes, the same sha256.
  The record's first frame: 149684 bytes, sha256 `513dc8c5e7fada1b...`. The
  stored image is the chosen one, not the first.
- The instance was stopped afterwards (its own PID, command line checked first).
  Its folder stays in the lane's scratch.

Shots: `dev-results-1440.jpg`, `dev-second-1440.jpg`, `dev-after-1440.jpg`.

### The patch is inert everywhere else

Each surface loaded twice with the setting ON: once as shipped, once with a
prescript that drops every `ImageInput` registration (`pre-drop-imageinput.js`,
which reported dropping 1 each time), i.e. the page exactly as it is without this
bundle. Stash's edit form opened with a real click on its Edit control; the markup
around every image button was hashed (ids stripped); Set image was clicked and its
popover read.

| surface | how edit opened | owned host | markup hash with / without | Set image popover | page errors |
|---|---|---|---|---|---|
| owned performer page 710, edit hand-off | Edit | 0 | `44162d53` / `44162d53` (Stash's nodes; the theme's own image buttons, whose order varies with injection timing, left out) | From file, From URL, From clipboard, file input | 0 / 0 |
| scene 16332, Edit tab | Edit | 0 | `f66fcf05` / `f66fcf05` | same | 2 / 2, both `stashUserscriptLibrary7dJx1qPFork` ("findScene.performers is not iterable"), another plugin, identical without this bundle |
| studio 442 (owned studio page) | Edit | 0 | `85c0c903` / `85c0c903` | same | 0 / 0 |
| tag 350 | Edit | 0 | `85c0c903` / `85c0c903` | same | 0 / 0 |

Shots: `inert-perf-with.jpg`, `inert-scene-with.jpg`, `inert-studio-with.jpg`,
`inert-tag-with.jpg`.

### Other checks

- Hand-back: "Use Stash's form" drops the class, Stash's form shows with its Save
  button (`handback-1440.jpg`); "Use Refract's create page" (first in the row, at
  y 99) brings the stage back with one host.
- Setting off: Stash's form and theme only (`setting-off-1440.jpg`).
- The settings row renders in "Pages and lists Refract draws" between Studio page
  and Tag page, switch on by default (`settings-row-1440.jpg`).
- The author's server UI config was read after the runs: no `ownCreatePage` key
  (53 refract keys, none of this lane's).
- `node --check refract.js` and `tools/lint/run.sh refract.js` exit 0 at every
  commit; `tsc --noEmit` and `vite build` clean in `pages-create/`; CSS braces
  balanced.

## 4. Ledger rows (left open)

- **`/scenes/new` can use the same door (recommendation, not built).** At v0.31.1
  `SceneEditPanel` renders `ImageInput` for the cover (`SceneEditPanel.tsx` 883)
  and `SceneCreate` renders the panel, so the same pass-through override can add a
  host there on `/scenes/new` alone. What an owned scene create page must redo that
  Stash's form does for free: `from_scene_id` (copies the source scene's fields and
  fetches its screenshot as the cover) and `file_id` (sent as `file_ids` on
  `sceneCreate`), the URL scrape and its compare dialog, and the dialog's plus
  buttons that create performers, studios and tags before the scene exists.
  Recommend it as its own lane, composed-first when `from_scene_id` is present,
  with the cover chosen among the source screenshot and the scraped images the way
  this page chooses a face. The Mint's phase 0 phone fix for `/scenes/new`
  (`12_mobile.css`, branch `create-pages`) is independent and still unmerged.
- CLOSED by create-fix (`docs/briefs/create-fix/BUILD_LOG.md` 3). **No unsaved-changes prompt.** Stash's form prompts when dirty; this page does
  not, so leaving with an edited draft loses it silently. Candidate: react-router's
  `Prompt` from `PluginApi.libraries.ReactRouterDOM` while the draft differs from
  the picked record.
- CLOSED by create-fix (4: the name travels as `?q=`). **"Use Stash's form" does not carry the draft.** Carrying it means writing into
  Stash's formik from outside React, the DOM-patching this page exists to avoid;
  the link says so.
- **"Add and start another" and tag creation were not run end to end.** Under the
  guard both writes are swallowed; the throwaway run made the one create the brief
  allows. The code path after a confirmed create is five state resets.
- **Stash's stash-ID search modal** (`StashBoxIDSearchModal`) is not offered; stash
  IDs are endpoint and ID rows, and the picked record fills its own. The modal is
  reachable through "Use Stash's form". Candidate: `PluginApi.loadableComponents`
  if it ever publishes it.
- **Per-link scrape** (Stash's scrape button on each URL row) is covered by pasting
  a link into the search field, not per row.
- **No-image preview**: Stash's default picture is served only for a stored
  performer (`/performer/<id>/image?default=true` 404s for any other id), so the
  card shows its empty ground and the caption says Stash supplies one.
- **Performance not measured** (observer handler time, style-recalc x30, node
  count): candidate cards are real `PerformerCard`s the theme decorates, 10 on a
  typical search, up to what StashDB returns. Measure against the performer list
  before release.
- **The dev instances the brief names are gone** (see section 3). The overseer may
  want the fixtures rebuilt; this lane's throwaway instance is a release binary,
  not a development build.
- **Default ON** follows this lane's brief; LANE_TEMPLATE rule 5 still says new
  owned pages default OFF. One of the two wants updating.
- **Reload scrapers** is a mutation; the guard swallows it, so it was not
  exercised.
