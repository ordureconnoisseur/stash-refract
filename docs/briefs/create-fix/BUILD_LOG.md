# Build log: create page fixes (create-fix)

| | |
|---|---|
| Tree | `C:\Users\ethork\Projects\stash-refract-createfix`, branch `create-fix`, from `entity-pages` at `848ca8a` |
| Bundle | `pages-create/` only. `refract.js` and the theme's CSS untouched (`git diff 848ca8a -- refract.js css` is empty) |
| Rig | probe copy on port 9256, `PROBE_LANE=create-fix`; substituting proxy (`subproxy.js`, copied from the create-mint lane) on :9267 serving this tree's whole manifest over the auth proxy :9998; prescript = the shared `pre-all.js` (unedited copy, write guard on) plus the create lanes' `performerCreate` body recorder and the `refract.ownCreatePage` seed. Every run prints the `pages-create/dist` fingerprint and HEAD it measured. |
| Deploys | none to `C:\Users\ethork\.stash\plugins\refract\`. The throwaway instance's own plugins folder only (point 5) |

Commits: `a3b843f` stat strip; `3af97d3` dates; `52a3982` leave prompt and
the hand-back with the name; `b186939` leave copy; `0578554` the preview card
redraws on a tag count change; `779eb83` header note; the commit carrying
this log.

## 1. The lone Age pill

**What the theme does, measured.** `/performers?q=AIKA` on the author's
Stash, DOM card (`refract.webglPerformerGrid` pinned to "0" in the probe),
author's slots `rating,age,o,scenes`. Performer 455 has a birthdate and
nothing else. Her strip is 255.8 wide and holds all four slots, spread
`space-between` edge to edge: Rating "-" at x 308.9, Age 36 at 373.6,
O Count "-" at 440.9, Scenes "-" at 513.0; every pill `display: grid`,
opacity 1 (the dashes are at full strength; no stylesheet dims
`stash-perf-empty`). The WebGL grid on the same query draws the same four
pills (`gl-one-stat-1440.jpg`). The rule is refract.js's, stated beside
`anyStat` in `buildPerformerStats` and ported to `grid/src/plate.ts`: every
slot the author chose, in the author's order, an empty slot as a dash, and
no strip at all when no slot has a value. Centred pills with the empties
left out is the card BACK's rule (`16_playing_card.css`,
`.refract-mb-stats`, "a chosen selection"), not the front's.

**What was wrong.** The Mint lane hid every `stash-perf-empty` pill on the
preview (its item 6), which drew a front the list never draws: one Age pill
stranded hard left by `space-between`.

**Fix.** The two hiding rules are gone from `create.css`; the preview is the
card the list will draw. Also found: the theme builds a card's strip once,
and the preview card's remount key did not include the tag count, so a Tags
slot kept the count the card was first drawn with ("Tags -" after adding
Blonde). The key now carries the tag count and the death date.

| case (slots) | 1440 | 390 |
|---|---|---|
| one stat, `rating,age,o,scenes` (the author's) | Rating - 331, Age 26 414, O Count - 501, Scenes - 593, strip 323 wide | Rating - 79, Age 26 136, O Count - 195, Scenes - 260 |
| two stats, `rating,age,tags,scenes`, tag Blonde added in the drawer | Rating -, Age 26, Tags 1, Scenes - | same, Tags 1 at 206 |
| all stats, `age,tags` | Age 26 at 331, Tags 1 at 605 (edges of the strip) | Age 26 at 79, Tags 1 at 263 |

The two-slot list on `/performers` lays out the same way (AIKA: Age at 308.9,
Tags at 512.1 in a 255.8 strip; `dom-two-slots-1440.jpg`). For a performer
not yet in the library, rating, O count and scene count are always empty, so
with the default slots the preview shows at most one real value (Age); the
two- and all-stat cases need a slot list with a DOM-sourced count the draft
can fill (Tags). Slot lists were pinned in the probe's localStorage only.

Shots: `{d,l}{1440,390}-one-stat.jpg`, `-two-stats.jpg`, `-all-stats.jpg`,
`dom-one-stat-1440.jpg`, `gl-one-stat-1440.jpg`, `dom-two-slots-1440.jpg`.

## 2. Dates

**Finding: the owned performer page has no date formatter.**
`pages/src/performer/format.ts` formats age, weight, country and career
range, and `Readout.tsx` prints the birthdate raw ("26 (1999-12-15)") and
"Died" raw. The partial-date-aware formatters in the tree are the group
page's `releaseDate` (English month names, not the locale) and the scene
page's `formatDate` (the locale, but no partial dates). So the rule here is
Stash's own, which is what its performer panel shows on hover:
`TextUtils.formatFuzzyDate` (v0.31.1 `ui/v2.5/src/utils/text.ts`), in
Stash's interface language through react-intl, in UTC:

| stored | en-US (this Stash) | en-GB | de-DE |
|---|---|---|---|
| 1999 | 1999 | 1999 | 1999 |
| 1999-12 | December 1999 | December 1999 | Dezember 1999 |
| 1999-12-15 | December 15, 1999 | 15 December 1999 | 15. Dezember 1999 |
| 1999-02-31 | 1999-02-31 (printed as typed) | same | same |

`pages-create/src/create/format.ts` (new): `fuzzyDate` and
`useStashLocale` (react-intl's `useIntl().locale` from
`PluginApi.libraries.Intl`, else the browser's). Born, Died and both ends of
Career go through it; the drawer's inputs keep ISO. The author's Stash is set
to en-US (`configuration.interface.language`), so the read-out says
"December 15, 1999"; the Mint's "15 December 1999" is the en-GB form of the
same rule.

Measured on screen: "Born: December 15, 1999"; after typing 1999-12, 2024,
2018-05-14 and 2023-11 into the drawer: "Born: December 1999", "Died: 2024",
"Career: May 14, 2018 to November 2023". Shots `{d,l}{1440,390}-one-stat.jpg`
(full date), `{d,l}{1440,390}-dates-partial.jpg` (partial dates; the 390
shots are scrolled to the back).

## 3. Unsaved changes

**How Stash asks.** `PerformerEditPanel` renders react-router's `<Prompt
when={formik.dirty} message="Unsaved changes. Are you sure you want to
leave?">`; Stash's `BrowserRouter` has no `getUserConfirmation`, so the
question is the browser's own confirm. The owned performer page's edit flow
has no prompt of its own: it delegates to Stash's form (`next`), so Stash's
`Prompt` is what asks there. This page has no Stash form in play, so it
renders the same `Prompt` from `PluginApi.libraries.ReactRouterDOM`.

**When it asks.** The draft is compared with a baseline taken at compose:
for a picked record, its fields, its first picture and its frame count (so
choosing another picture, adding one, or any field edit counts); by hand,
an empty draft (so anything in it counts, the name carried from the search
included, as the brief asks). Guarded: `Prompt` (links, the navbar, the dock,
Back) and `beforeunload` (reload, closed tab). Not asked: after a confirmed
add (a `leaving` flag set before the push), on "Back to search" (no
navigation; the stage never guards, the draft is discarded when another card
is picked), on the navbar's New performer while here (same route, the page
stays mounted), and on "Use Stash's form" (point 4). Opening the drawer and
closing it without an edit does not count (measured: no dialog).

Copy (6.21: says what happens and what is lost; OK leaves, Cancel stays):
"Leave without adding Mia Mor? Your changes on this page are not saved
anywhere." By hand: "Leave without adding Probe Person Zq? What you filled in
on this page is not saved anywhere." The reload question is the browser's
fixed text; pages cannot word it.

**The rig.** Headless Chrome blocks on a native dialog and paints none. The
lane's probe copy records every `Page.javascriptDialogOpening` (type,
message) and answers it (`{"dialog":"accept"}` flips Cancel to OK), adds a
`{"reload":true}` step, and an `{"overlay":true}` step that DRAWS the
recorded dialog into the page for the screenshot, labelled on screen as the
probe's drawing. The page stayed or left is read from a `window.__marker`
set before the attempt.

| case | dialog | result |
|---|---|---|
| pick, choose picture 2, navbar Performers, Cancel (1440 and 390, dark and light) | confirm, the copy above | stayed on `/performers/new`, marker kept, picture 2 still chosen |
| same, then OK | confirm | left for `/performers` |
| pick, picture 2, reload, Cancel (all four) | beforeunload | not reloaded, marker kept, picture 2 still chosen |
| same, reload, accept | beforeunload | reloaded, fresh stage |
| pick, no change, navbar | none | left |
| pick, picture 2, Back to search, navbar | none | left |
| pick, open the drawer, close it, navbar | none | left |
| by hand ("Probe Person Zq", no StashDB match), navbar, Cancel | confirm, by-hand copy | stayed |
| picture 2, "Use Stash's form with the name only" | none | Stash's form |
| real add on the throwaway (point 5) | none | `/performers/5/scenes` |

Shots: `{d,l}{1440,390}-leave-nav.jpg`, `{d,l}{1440,390}-leave-reload.jpg`,
`d1440-leave-byhand.jpg`.

## 4. "Use Stash's form" carries the name

The link now replaces the current entry with `/performers/new?q=<name>`
(the draft's name when composing, the typed text on the stage unless it is
a link), which Stash's `PerformerCreate` reads (`query.get("q")`, line 22 of
the patchable build; the same code in v0.31.1). Its formik has
`enableReinitialize`, so the name lands as an initial value and the form is
not dirty. Nothing else is carried (the author's ruling).

**Why the owned page does not take the route back.** The owned page reads
`?q=` too (it searches on arrival), so the query cannot say whose visit this
is. The hand-back marks the entry: `history.replace({..., state:
{refractStashForm: true}})`. The host (`index.tsx`) draws only "Use
Refract's create page" while the current entry carries the mark, reads it at
boot and on every `stash:location`, so the hand-back holds for that visit
through a reload and through Back and Forward onto it. A new visit (a link,
the navbar) is a new entry without the mark and opens on the owned page as
before. "Use Refract's create page" clears the mark in place with
`history.replaceState` (no navigation, so no router prompt) and the owned
page mounts and searches the name. A replace, not a push: Back leaves the
route as before.

Copy: composing with a name, "Use Stash's form with the name only
(everything else here is left behind)"; composing with no name, "Use Stash's
form instead (it starts empty; nothing here is carried over)"; stage with a
typed name, "Use Stash's form with this name", else "Use Stash's form".

Measured (1440 and 390, dark and light): no dialog after changing the
picture; `/performers/new?q=Mia%20Mor`, owned false, Stash's form visible
with Name "Mia Mor", the mark present. Reload: no dialog, still Stash's form
with the name and the way back (1440 dark). "Use Refract's create page":
owned, the field holds "Mia Mor", 10 cards. From the stage, "Kay Kay": the
same with Name "Kay Kay". Shots `{d,l}{1440,390}-stashform.jpg`,
`d1440-stashform-reloaded.jpg`, `d1440-stashform-return.jpg` (these two from
`b186939`, the same hand-back code).

## 5. One real create on a throwaway

Instance: `scratchpad\createpatch-test\`, `stash-createpatch.exe`
(`v0.31.1-169-g1c57e4db`, schema 86, status OK), started on
127.0.0.1:9993 with that folder's `config.yml` (every path inside the
folder), plugins folder only. Deployed: `git archive 0578554` (dist identical
at `779eb83`), with the tree's dev-plugin manifests, `.github`, docs and
design folders removed (a first `plugins` read listed eight `refract-*-dev`
plugins from the archive's dev manifests; after removal and
`reloadPlugins`, `refract` alone). `DEPLOYED_FROM.txt` written there.

No stash-box on that instance, so the probe browser was stubbed as the
owned-create lane did: its configuration answers carry one stash-box
(StashDB) and `ScrapeSinglePerformer` is answered with that lane's captured
real StashDB answer for "Mia Mor" (stub hit once). Prescript: `pre-all.js`
segment 1 (error capture) copied unedited, its write guard left out on
purpose for this one instance, plus the stub and the body recorder
(`pre-dev.js`). The instance already held a "Mia Mor" (id 1, owned-create's
run), so the library plate showed and the draft took a disambiguation in the
drawer, which is Stash's rule for a second performer of the same name.

Real clicks: search, first card, the SECOND picture (card image =
`b1d8a949-...`; the first is `a97aa399-...`), Correct something,
disambiguation "create-fix probe", Add to library in the drawer foot.

- One `performerCreate`; `image` = `https://stashdb.org/images/b1d8a949-e5f7-4e7d-b9f7-0fb604b1f33f`.
- Navigated to `/performers/5/scenes`, toast "Added Mia Mor to your
  library", no leave dialog, zero console errors, zero page errors.
- GraphQL read: `findPerformer(id: 5)`: "Mia Mor", "create-fix probe",
  FEMALE, US, 1999-12-15, 163 cm, career_start 2018, aliases Gia, Mia K, Mia
  Kay, ten URLs, stash ID `fdd0fd98-1933-40b7-91e5-a1250b254737` on StashDB.
- Bytes: `/performer/5/image` 120758 bytes, sha256 `095ff4c8...2c2460`; the
  chosen frame fetched from stashdb.org: 120758 bytes, the same sha256; the
  first frame: 149684 bytes, `513dc8c5...a55f548`. The stored image is the
  chosen one.
- Instance stopped (PID 9376, its command line checked first).

Shots: `dev-results-1440.jpg`, `dev-second-1440.jpg`, `dev-drawer-1440.jpg`,
`dev-after-1440.jpg`.

## 6. Checks

- Page errors: every run against :9998 reports exactly one
  `window.__consoleErrors` entry, Apollo's report of the guard's swallowed
  `ConfigurePlugin` (the known rig line; `__swallowedOps` holds only that).
  The throwaway run: zero. Horizontal overflow 0 in every state, every width,
  both modes.
- `ImageInput` inertness, re-run with this tree and with every `ImageInput`
  registration dropped, real Edit clicks, Set image opened:

| surface | hash with / without | hosts | Set image popover | console errors with / without |
|---|---|---|---|---|
| performer 710 | `44162d53` / `44162d53` | 0 | From file, From URL, From clipboard, file input | 1 / 1 |
| scene 16332 Edit | `9e427905` / `9e427905` | 0 | same | 3 / 3 (two are another plugin's "findScene.performers is not iterable", identical without) |
| studio 442 | `85c0c903` / `85c0c903` | 0 | same | 1 / 1 |
| tag 350 | `85c0c903` / `85c0c903` | 0 | same | 1 / 1 |

  (The scene hash moved from the Mint lane's `4d46cd05`; equal with and
  without this bundle, which is the claim.) Shots `inert-*-with.jpg`.
- The author's server UI config after every run: 53 refract keys, no
  `ownCreatePage`, `pcPills` still `rating,age,o,scenes`; no "Mia Mor" in the
  author's library.
- `tsc --noEmit` and `vite build` clean at every commit; `node --check
  refract.js` and `tools/lint/run.sh refract.js` exit 0.

## 7. Ledger

Closed:

- owned-create "No unsaved-changes prompt" (point 3).
- owned-create "Use Stash's form does not carry the draft": it carries the
  name, in Stash's supported way; the rest stays behind by ruling, and the
  link says so (point 4).
- create-mint "the real create on a throwaway instance" (point 5); "Add and
  start another" end to end and tag creation are still not run.
- create-mint item 6 (the preview's pills) reversed to the theme's strip
  rule (point 1).

Open:

- **The owned performer page prints dates raw** ("26 (1999-12-15)", "Died"
  raw). `format.ts` here is the candidate to share; the performer lane's
  call, not done here (`pages/` is not this bundle's).
- **Query-sourced pill slots on the preview** (height, career, measure,
  weight): refract.js fills them by a batched `findPerformers` keyed on the
  card's `/performers/<id>` link. The preview's id is "new", so they stay
  dashes and the strip is drawn even when no slot has a value. Filling them
  from the draft needs refract.js to take values from the card instead of a
  query; not done (refract.js untouched).
- **A dirty Stash form behind the owned page.** After "Use Stash's form",
  typing into Stash's form, then "Use Refract's create page", Stash's form is
  hidden but dirty and its own `Prompt` stays armed; with a dirty owned draft
  too, two prompts compete (react-router keeps one). Predates this lane.
- **Reload on the owned page asks with the browser's fixed wording**; nothing
  to do, noted so nobody tries.
- "Add and start another" end to end and tag creation, still unrun.
