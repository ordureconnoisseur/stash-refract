# Refract tests

Two kinds of test live here, and none of it ships: publishing copies only
the files `.github/workflows/sync.yml` lists, and `tests/` is not one of them.

- **Smoke suite** (`smoke/`): starts its own Stash on a made-up library,
  installs Refract and a fake plugin into it, and drives headless Chromium
  and headless Firefox through the pages and features that have broken
  before. About 3 minutes for both browsers (they run side by side),
  plus 1 to 2 for page/scenes-cold's ten new browsers; longer on a busy
  machine (8 minutes for Chromium at a load average of 33).
- **Unit tests** (`unit/`): the small pure parts of the bundles (the top
  bar's saved order, icon cleaning and weights, which key each nav item
  gets, the card-picture maths) and the smoke suite's own write guard.
  About 1 second.

## Running them

From the repo root:

```sh
npm --prefix tests run unit          # unit tests
npm --prefix tests run smoke         # smoke suite, both browsers
node tests/smoke/run.mjs --browser chromium
node tests/smoke/run.mjs --only topbar/,performer/
node tests/smoke/run.mjs --rev d194a99     # test an old commit, not the working tree
node tests/smoke/run.mjs --tree ../stash-refract-x   # test another checkout's files
node --test tests/unit/dom.test.mjs        # one unit test file
```

Smoke options:

| Option | What it does |
| --- | --- |
| `--browser chromium\|firefox\|both` | which browsers (default both, side by side) |
| `--rev <commit>` | install that commit's Refract instead of the files on disk |
| `--tree <dir>` | install the files of another checkout (a git worktree), uncommitted changes and all |
| `--only a,b` | run only checks whose id contains one of the words; any set of checks works on its own |
| `--no-retry` | fail a check at its first failure (see FLAKY below) |
| `--keep` | leave the run's Stash folder in `~/.cache/refract-tests` to look at |
| `--rebuild-library` | throw the placeholder library away and make it again |

The smoke suite installs the bundles' built `dist/` files as they are on
disk (or in the commit, with `--rev`). Build a bundle first if you changed
its source.

Each check prints one line with a reason:

- **PASS**: it passed the first time.
- **FLAKY**: it failed, then passed when tried once more. The line gives
  the first failure's reason. A flaky check is not a pass: the summary
  says "PASSED WITH FLAKY CHECKS" and lists them, so look at why. The
  exit code stays 0.
- **FAIL**: it failed twice (or once, with `--no-retry`). The line gives
  both reasons.

At the end comes a summary, and the exit code is 1 if anything failed. A
failed try saves a screenshot under `tests/out/<time>-<pid>/` (ignored by
git).

Every wait in the suite is a wait for something to be true on the page,
not a fixed pause. Its time limit is scaled to the machine: the runner
times how long the browser takes to start and to load a first page, and
on a slower machine (or with other suites running at once) multiplies
every limit by up to 4. The first line for each browser says by how
much ("waits x1.00").
It times the home page again every two minutes, because a PC that was
quiet at the start may not stay so, and goes by the slowest of the first
and the last two readings; it says so when that changes ("waits now
x2.10").

### What it needs

- Node 22.18 or newer (it runs the TypeScript sources directly, no build).
- A Stash binary at `~/.local/bin/stash` (or set `REFRACT_TEST_STASH`).
  For another version, a development build say, set `REFRACT_TEST_CACHE`
  as well: a library made by one version may want migrating in another.
- ffmpeg and ffprobe in `/usr/bin`.
- Chromium at `/usr/bin/chromium` (or `REFRACT_TEST_CHROMIUM`).
- Firefox at `~/Apps/firefox-developer-edition/firefox` (or
  `REFRACT_TEST_FIREFOX`). It always gets its own empty profile and
  `--no-remote`, so it never touches a profile in use.
- Scratch space in `~/.cache/refract-tests` (or `REFRACT_TEST_CACHE`).
- For `--browser android` only: Google's Android emulator (see Android below).

No npm packages. Nothing is installed.

### Android

`node tests/smoke/run.mjs --browser android` runs the phone checks in real
Chrome on Android, in Google's Android emulator, instead of a desktop
browser made phone-sized. It catches what emulation can't: Android Chrome's
own engine build, its address bar resizing the page, the phone's GPU path
(through the host GPU), and Android killing or restarting processes.
It is not part of the ship gate.

- The SDK is in `ANDROID_HOME` (default `/mnt/cool/android-sdk`, kept off
  /home for space) with `platform-tools`, `emulator` and
  `system-images;android-36;google_apis_playstore;x86_64`, which has Chrome.
- The virtual phone is the AVD `refract-android` (a Pixel 7: 1080 x 2400,
  pixel ratio 2.625, a 411 px wide page; 4 GB of memory, host GPU) in
  `ANDROID_AVD_HOME` (default `$ANDROID_HOME/avd`). Make it with
  `avdmanager create avd -n refract-android -k "system-images;android-36;google_apis_playstore;x86_64" -d pixel_7`,
  then set `hw.ramSize=4G`, `hw.gpu.enabled=yes`, `hw.gpu.mode=host` and
  `hw.keyboard=yes` in its config.ini.
- The first run sets the phone up (screen always on, Chrome without its
  welcome screens) and leaves a `refract-ready` mark in the AVD. Every run
  after that cold-boots it read-only (about 25 s), so no run sees another's
  leftovers. There are no snapshots: the emulator cannot save one while
  Android draws with the host GPU's Vulkan.
- The phone has no internet. With it, Google Play services updates itself on
  every boot and force-restarts Chrome to load the update, mid-check.
  Stash and the fakes reach the phone over adb (`adb reverse`), at the same
  ports as on this machine.
- The phone's own screen is the phone size: a check that asks for 390 x 844
  gets the real 411 px page; one that asks for another phone size gets that
  size at the phone's pixel ratio. Desktop checks don't run.
- Each run keeps Android's log as `android-logcat.txt` in its run folder
  (with `--keep`), and `android-events.txt` notes what was on screen when a
  tab's connection dropped.
- A box with focus brings up the keyboard's bar (48 px with
  `hw.keyboard=yes`; the whole on-screen keyboard without it), and the page
  pans under it. A tap is aimed on the visual viewport, so `tap()` moves a
  point measured with `getBoundingClientRect` by the visual viewport's
  offset, and `press()` waits for its target to hold still before reading it.
- The image's Chrome is 133. Without a Google account on the phone, Play
  doesn't update it.

### What it will never do

- Touch your own Stash. Every run starts a new Stash on a free port, with
  its own database copied from the placeholder library, and deletes it at
  the end. The code refuses any folder that is not under a
  `refract-tests` scratch folder, and refuses `~/.stash`.
- Let a page write. Every page loads with a guard (`lib/guard.mjs`) that
  refuses every GraphQL mutation and every request that is not a GET,
  except saving Refract's own settings. The guard reads each GraphQL
  request with a small parser of its own (no package): a write is let
  through only when the whole document is one mutation holding exactly
  one field, `configureUISetting`, with `key: "refract"` written out as a
  string. A second mutation in the same request, the allowed words inside
  a comment or a string, a fragment, a directive, a key passed as a
  variable, or a request it cannot read are all refused. Refused writes
  fail the check that caused them. The first check, `writes/guard-works`,
  proves the guard holds; the last, `writes/summary`, lists what was let
  through. `unit/guard.test.mjs` covers the parser.

  The Edit page checks (`edit/save-*`, `edit/only-changed-fields-sent`,
  `edit/custom-fields-survive`) have to save. Each one makes its own
  throwaway performer over GraphQL, then gives the page a permit for it
  (`ctx.permit("performerUpdate", id)`). A permit lets through one more
  shape and no other: a document with exactly one mutation, holding one
  field with that name, whose only argument is `input`, passed as a
  variable whose `id` is the permitted one. Anything else (another
  performer, a second field, an inline input, a directive) is still
  refused. Each permitted write is noted, and its variables are kept so
  the check can read exactly what the page sent (`ctx.captured()`). The
  check removes its permit and deletes its performer when it ends.

  A create has no id, so a check that has to make a record (the tag a
  scrape check adds, the performer the New performer page saves) is
  permitted it by its exact name instead
  (`ctx.permitNew("tagCreate", "Glitter")`): the same one-field shape,
  an input with no id and that `name`. Its captured write is
  `{ field, name, variables, at }`.

  One limit: in Firefox the protocol the suite uses (WebDriver BiDi) does
  not show request bodies, so the network-side check that no write
  reached Stash (`leaks`) only sees the method and address there. The
  in-page guard works the same in both browsers.
- Use more than the background cores: everything it starts runs on cores
  8-15 and 24-31.
- Reach a real scraper site or stash-box. The scrape checks use fakes
  (below, "The fake scraper and stash-box"), answered on 127.0.0.1 by the
  suite itself, and the test Stash's proxy is set to a closed local port,
  so anything else it tried to fetch would fail.

## The ship gate

Pushing `main` publishes Refract to every user, so a push to `main` needs a recorded test pass for the exact commit being pushed.

1. In a clean checkout whose HEAD is the commit to ship, run `node tests/gate.mjs`. It runs the unit tests, then the smoke suite on that tree with retries off, in Chromium and then in Firefox, one after the other (Firefox Developer Edition stalls when both run side by side under load; the plain smoke command still runs them side by side). A pass is recorded only when nothing failed and nothing was flaky. Records live in `.git/refract-gate/<commit>.json`, shared by every worktree.
2. Push. The pre-push hook (`tests/hooks/pre-push`) refuses a push to `main` without a record for that commit. Pushes to other branches are not checked.

Install the hook once per clone with `sh tests/install-hooks.sh` (it copies the hook into the repository's shared hooks folder). `REFRACT_GATE_SKIP="<reason>" git push ...` lets one push through without a pass; it is printed and logged to `.git/refract-gate/skips.log`, and is only for when the user has said so.

## The placeholder library

Built once into `~/.cache/refract-tests/library-v<N>` (about 25 MB, about
10 seconds) and reused. Every picture and clip is drawn by ffmpeg from its test patterns,
so `lib/library.mjs` alone makes the same library again. It holds 20 short
clips, 61 pictures in 4 galleries (one of them, "Whole Roll", holds 46
small ones: more than Stash shows on a page, and many rows taller than
the window), and made-up performers, studios (with a
parent network), tags (with parents) and two groups (one with front and
back covers), all with ratings and dates. Some performers carry Refract's card
picture fields (`refract_front`, `refract_back`) and one carries
Ascension's `hotornot_stats`. Four scenes carry a scene code (one of them
long), and one has a title too long for a card.

If you change the recipe, bump `RECIPE` in `lib/library.mjs`; the old
library is then rebuilt on the next run.

## What the smoke suite checks

Desktop is 1600x1000; phone is 390x844 with touch (Chromium) or just the
size (Firefox, which has no touch emulation over its remote protocol).

| Check | What it proves |
| --- | --- |
| `writes/guard-works` | a mutation by fetch and by XHR is refused and never reaches Stash, and so are two hidden behind the allowed write |
| `page/<name>` | home, scene list and page, performer list and page, studio, tag, group, galleries, images, settings and New performer load with no exceptions, no console errors and no failed requests, Refract's own surface for the page can be seen, and the screen is not one flat colour (desktop and phone). Pages listed in `LAYOUT` (`smoke/checks/pages.mjs`) also check their layout: on desktop the scene player takes the row beside the details panel |
| `page/scenes-cold` | ten first visits, each from a new browser with its own on-disk profile and with nothing of Refract's saved on the server: home, then a full load of /scenes, and the scene list draws every time (desktop) |
| `page/cold-first-canvas` | three more first visits from new browsers: when the first of Refract's canvases goes into the home page, Stash's browser database is already made (listed at version 2), and a full load of /performers at that moment draws the list (desktop) |
| `click/<grid>-card` | on each canvas grid (performers, scenes, studios, tags, groups, galleries, images) a click or tap on the first card opens it: the address becomes the card's link and that page draws |
| `settings/round-trip-to-another-device` | Blue accent, Larger text and hidden favourite hearts, set by clicking Refract's settings panel, reach the server and show in a second browser with empty storage (`--accent` #3b82f6) |
| `writes/cold-boot` | a first visit from a new browser, with nothing saved on the server, saves Refract's settings exactly once (`COLD_BOOT_WRITES` in `checks/outcomes.mjs`) |
| `gallery/picture-list-scrolls` | on the long gallery's page the picture list is drawn all the way down wherever it scrolls (on a desktop it scrolls inside its own panel, not the window): scrolled half way and to the end, the canvas covers all of the list in view, every row in view has its click targets, and no card in view is the flat page background in a screenshot (forum report 239) |
| `gallery/image-title-switch` | the card customiser's "Image card" title switch, pressed to Hidden in the settings panel, sets its class and reaches the server; on the long gallery's canvas list each image card is then shorter by one title row (12 to 60 px), a live flip back restores the height without a reload, and with Refract's lists off every `.image-card .card-section-title` on Stash's own cards is hidden (forum report 239) |
| `gallery/image-title-images-list` | with the Image card title Hidden, a card on the Images list (the other page the image canvas draws) is one title row shorter |
| `topbar/present` | Refract's top bar replaces Stash's on desktop |
| `topbar/first-run-order` | its first order is Stash's library order, then the plugin buttons |
| `topbar/tab-first` | the first Tab lands in the bar |
| `topbar/plugin-buttons` | a plugin's two nav buttons are copied in, with their labels |
| `topbar/solid-icon-weight` | a solid icon is drawn smaller (`--ico-s` under 1), an outline one is not |
| `topbar/plugin-dropdown-click` | the plugin's drop-down opens over its copy and a pick reaches the plugin |
| `topbar/plugin-dropdown-keyboard` | the same with Enter and the arrow keys, and focus comes back |
| `topbar/label-change-keeps-place` | a button that changes its label and icon keeps its place |
| `topbar/drag-past-line-and-back` | dragging a button past the line hides it, dragging it back shows it again in the same place |
| `topbar/menu-reset` | right-click, Hide, then Reset puts back Stash's order |
| `topbar/menu-opens-tabs` | right-click, Open in new tab, then Open in new window: Performers opens in this window, then in another, and this page stays |
| `topbar/library-links-go-there` | a click on each library link on the bar (Scenes, Images, ..., Settings) lands on its page |
| `topbar/phone-dock` | on a phone there is no top bar and the dock shows at the bottom with at least 5 buttons that can be seen |
| `topbar/dock-links-go-there` | a tap on each link in the phone dock lands on its page |
| `topbar/resize-keeps-drop-offset` | resizing a loaded page across each button-size step (1440, 1442, 1922, 2562, back to 1440): the buttons change size at each step and, three frames later, the drop-down offset `--dl` is 8 px left of the line again |
| `performer/no-raw-fields-*` | the card-picture fields never show as raw text on the performer page, while other plugins' fields still list |
| `performer/card-picture-tiles` | the profile draws no Front and Back tiles; on the Edit page they show under the card with the stored crop and pick, the sheet opens with focus inside, Escape closes it |
| `performer/first-flip-shows-back` | the first flip of a performer card shows a back, not a blank (desktop click and phone tap) |
| `edit/opens-refract-page` | the Edit button and the `e` key open Refract's Edit page; with "Edit opens" set to Stash's form, both open Stash's form, and its Cancel comes back (desktop) |
| `edit/opens-fresh` | details, hair colour and an alias written over GraphQL after the profile loaded show on the Edit page when it opens (the page reads the performer from the server, not Stash's cached copy), with no changes counted, and Cancel writes nothing (desktop) |
| `edit/default-face-light` | the default picture: on the Edit page of a performer with no picture the card shows that performer's own `?default=true` picture with nothing looked up; a name typed there, and the same name by hand on the New performer page, borrow the picture Stash serves for that name (same rule slot, same bytes) from a page of at most 100 performers; nowhere does Apollo warn that Stash's cached configuration was replaced, Stash fetch its whole Configuration again, or a query ask for every performer (desktop) |
| `edit/stash-form-link` | "Use Stash's form" shows once (in the foot on a desktop, the sheet's head on a phone), opens Stash's form, its Cancel comes back to Refract's profile, and Edit opens Refract's page again |
| `edit/layout` | the sheet's eight sections in order, "No changes yet" with Save off, no sideways scroll, the tiles under the card and not on the profile; on a desktop the card column is sticky beside the sheet; on a phone (390 px and again at 393 px) the column is in the flow, the card, picture, tiles and sheet do not overlap, the card fits the screen and the one-row foot sits above the dock |
| `edit/card-holds-still` | on the Edit page and the New page the card is its full height from its first frame (no 200 px placeholder frame), and the Edit page's tiles never move once drawn; on a phone measured at 393 px |
| `edit/borrowed-dateinput-patched` | all four date fields are Stash's own DateInput: the fake DateInput plugin's marker shows in each (desktop) |
| `edit/cancel-sends-nothing` | three changes show on the card as they are typed; Back to and a link ask before leaving and stay when told to, a reload would ask, Cancel leaves without asking, and nothing is written |
| `edit/save-every-field` | every field, the picture and a custom field saved and read back, the sheet reopened with them, then every field cleared and read back; only the changed fields are sent, custom fields go as `partial` and `remove` (never `full`), and `refract_front` and `refract_back` stay (desktop) |
| `edit/only-changed-fields-sent` | a save of details, one tag and a picture from a file sends `id`, `details`, `tag_ids` and `image` and nothing else, and every other field reads back unchanged (desktop) |
| `edit/custom-fields-survive` | with a foreign custom field seeded and another written over GraphQL while the page is open, a save of one field leaves both and the card picture fields alone; then add, change and delete through the sheet go as `partial` and `remove` (desktop) |
| `edit/lists-keep-outside-changes` | an alias, a link, a tag and a stash ID added over GraphQL while the Edit page is open survive a save that renames another alias and link, adds a tag and changes a stash ID; the save sends only the four lists (desktop) |
| `edit/custom-multiline-kept` | a custom field of several lines (stashScribe's review, 6 line breaks): a save of another field leaves it byte for byte; the sheet shows it once, in a box of several lines of Refract's (Stash's editor lists the other keys), a new field named after it is refused, and one letter typed at its end saves every line break as `partial` (desktop) |
| `scrape/edit-fill-by-name` | the Edit page's fill from the fake scraper by name: the sources (stash-box first), the results, the change list field by field with its count and the foot agreeing, "5' 7\"" as 170 cm and "121 lbs" as 55 kg, no alias that repeats the name, the library's tag names, three pictures listed and none chosen; Save sends only those fields, the profile comes back with its Edit button in view, and the read-back has the new values and everything else unchanged, custom fields and card pictures included |
| `scrape/edit-fill-by-link` | the same from a pasted link the scraper claims: the fields, the one picture (read by Stash into a data address) listed and not chosen, Save sends only those fields (desktop) |
| `scrape/edit-fill-from-box` | the fill from the fake stash-box: its stash ID added beside another box's, the fields filled, two pictures listed and none chosen; choosing the second sets it, the count goes up by one, Save sends it and the stored picture is that one byte for byte (desktop) |
| `scrape/edit-fill-nothing-new` | a fill whose values the performer already holds, from the stash-box and from the scraper (aliases in other capitals, a height as text): "nothing the sheet did not already hold", no field marked, Save off, nothing written (desktop) |
| `scrape/edit-fill-unknown-tags` | the tags the library lacks are listed as on the New performer page; adding one makes the tag (one permitted `tagCreate`) and puts it on the sheet, the other is not made, and Save sends the new tag's id (desktop) |
| `scrape/edit-fill-errors` | a failed search on the scraper and on the stash-box, empty answers on both, a failed read, a link that reads as nothing, a link whose read fails and a link no scraper claims each say so in words (no JSON, no "Internal system error") and leave the sheet exactly as it was; nothing is written (desktop) |
| `scrape/edit-fill-undo-cancel` | Undo puts every field and the picture list back; Cancel from deep in a filled sheet sends nothing, the profile comes back with its Edit button in view, and the performer reads back unchanged |
| `scrape/edit-fill-phone-fits` | on a phone the fill panel, its results, the change list, its buttons and the unknown-tag chips stay inside the screen, the fill row's parts do not overlap, a line's label does not cover its old value, and the page does not scroll sideways (phone) |
| `scrape/create-fill` | the New performer page with the same fakes: the stash-box record composed with its first picture chosen and its stash ID, then the scraper's (170 cm, 55 kg, no alias that repeats the name, the same unknown-tag list as the Edit page); Add to library sends one permitted `performerCreate` and the stored picture is the first one (desktop) |
| `scrape/create-fill-errors` | the New performer page: a failed stash-box and a link no scraper claims say so in words, with no doubled stop (desktop) |
| `scrape/create-read-keeps-typing` | the New performer page: a result of a slow scraper picked, then Fill in by hand pressed while it reads and a name and details typed; when the record comes back it is dropped, and the draft keeps what was typed (desktop) |
| `settings/accent` | the Refract section renders, Blue sets `--accent` to #3b82f6 and Orange puts back #f97316 |
| `settings/ascension-switch` | the Ascension history switch shows when performers hold its data, even with Ascension not installed |
| `settings/card-customiser-reset` | Reset card customiser (answered yes) drops every card element and place key from the server and this browser, so the Scene code is off and in its default place again and image card titles show; the card style is kept (desktop) |
| `scenecode/places` | the Scene code is off by default; in each of its three places the canvas scene grid's card reads it and a Classic card shows it where that place puts it (the pill under its 110px cap and clear of the performer circles), and a scene with no code shows nothing extra |
| `scenecode/home-rows` | the home page's scene rows read the newest scene's code in each of its three places, and only its title while the item is off |
| `scenecode/customiser` | the customiser's Scene code chip switches it on and the preview card shows a code, its menu moves it beside the counts, and both settings reach the server and a second browser |
| `performer/one-rank-badge` | when Ascension's late passes add more rank badges to the grid's performer cards, each card keeps one, the newest |
| `performer/age-at-death` | a performer given a death date reads her age at death, not the age she would be today, on the Performers page's canvas card, on her profile's Age tile (labelled "Age at death") and on the profile card's age pill; the death date is taken away again after |
| `customiser/stat-pills` | in the card customiser the performer card's stat pills on the front, the gallery back and the dossier's collector footer each take a press themselves (nothing lies over them), open their menu, and Move right swaps the first two in the stored list (a category tag makes the dossier available for the length of the check) |
| `customiser/pills-hold-still` | with every answer from Stash held back 150 ms and then 900 ms, the pointer resting on the dossier footer in the card customiser: its pills' press targets come up, and over 4 s none is taken away (measuring the footer before its answer came used to remove and rebuild them about twice a second, and an answer slower than 420 ms left stats with nothing to press) |
| `scenegrid/links-in-app` | on a scene card the tag count badge, a performer circle and the studio logo, each pressed for real where it is topmost, open their page as a route change (a marker on `window` survives), not a full page load |
| `lite/canvas-pages-rest` | in lite mode the lite stylesheet applies (the navbar turns opaque rgb(35, 35, 35)) and the canvas pages (home, performers, studios) stop drawing once the page is still |
| `list/phone-toolbar-plugin-button` | on a phone in Spanish, performers sorted by rating ("Puntuación") with a stand-in plugin button in the list toolbar, at 360, 390 and 412 wide, and an icon-only one at 390: every item inside the toolbar and none over another, the plugin's label on one line and not cut, the sort label whole or ending in an ellipsis, the search field at least 120 px, no sideways scroll, the caption under the toolbar shown once, and in every one of 40 frames after the search field takes focus and 40 after it loses it the toolbar the same height, with the plugin's button still there (forum report 253) |
| `tags/moving-pictures-play` | two new tags, one with an animated GIF and one with an MP4 for its picture (colour turning all the time, drawn by ffmpeg, with this run's mark in the bytes), on the tags list: the middle of each picture changes colour across three screenshots about half a second apart, and the GIF's still does with the pointer tilting its card; the tags are removed after (forum report 254) |
| `groups/covers-wide-for-landscape` | eleven new groups, seven with landscape covers (one 4:3, one square), two with posters and two with no cover of their own (Stash's film icon, which is left out of the count), each cover drawn by ffmpeg with this run's mark in its bytes, on the groups list: the boxes are wide 16:9 and every card is as wide as the others, and on a desktop a card is as wide as the scene grid's at the same size (within 1px); the groups are removed after |
| `groups/covers-tall-for-posters` | four lists of new groups, one after another in the same tab: mostly landscape covers is wide, mostly posters is tall 2:3 even with two coverless groups that would tip it if they were counted, three of each is tall (a tie goes tall), and the landscape list is wide again after them |
| `groups/covers-drawn-whole` | a landscape cover in a list of posters and a poster in a list of landscape covers, each a green grid with a red band at one end and a blue one at the other: both bands are on screen (the cover is drawn whole, not cropped), and the box beside the cover holds a darker, blurred copy of its green with no grid lines; then the same in lite mode (desktop) |
| `groups/covers-no-jump` | a list of eight new groups, six of them landscape, opened by a full load with a recorder running from the page's start: the first frame with cards already has the wide boxes, and from then until every cover is in, no frame changes the boxes, the first card's place and size, the grid's height or the root's height. A list whose covers answered too late to decide its shape draws on a guess by design: it is held to not moving, and another new list is opened to judge the wide boxes, four at most |
| `groups/covers-backdrop-follows-plugins` | with the stand-ins of `plugins/sfw-switch` and `plugins/image-blackout` both preloaded, on the landscape cover among posters: SFW on, the cover and its backdrop keep 35% or less of their detail and no sharp copy shows at the box's edges; off, both are whole again; Blackout on, no cover colour is left in the middle, the bands or the backdrop; off, whole again (desktop) |
| `dock/switch-keeps-page` | on a phone, from the home page, a tap on the dock's Studios, Scenes, Tags and Performers in turn: no frame is drawn between the tap and the new page being up (the old page's content gone, nothing loading, each canvas grid started anew with cards), counted at every animation frame in the page; before the fix each switch drew frames of an empty, near-black page (forum report 253) |
| `dock/switch-without-capture` | on a phone, with a stand-in for the browser's startViewTransition that never calls back (as Chrome on Android does while its GPU process hangs or restarts), a tap on the dock's Scenes, then Tags, still changes the page within 0.5 s plus the run's slack and lets go of the hold; before the fix the tap did nothing |
| `grid/address-bar-keeps-pictures` | on a phone, the window made 56 px shorter and then tall again, as when the address bar shows and hides: in the performer, scene and galleries grids no frame is darker than three quarters of the list at rest |
| `grid/lost-context-falls-back` | on a phone, the scene grid, the performer grid and the galleries grid in turn lose their WebGL context (WEBGL_lose_context) twice. Given back 300 ms later, the canvas grid stays and draws its cards again. Not given back, within 3.5 s (the 2 s wait for it, then 1.5 s) the canvas grid is gone and Stash's own cards are up in its place; a list opened straight after starts on Stash's grid without trying a context. Before the fix the grid's empty box stayed on the page over the near-black background, which is what Chrome on an Android emulator showed after its GPU process went (forum report 253) |
| `front/no-shift-scenes-last` | home reached inside the app with the scenes' answer held until the performer row is drawn: a loading scene or performer row stands at the height it is drawn at from the moment it is added, and nothing on screen moves (layout shift 0.05 or less in Chromium). The failure names what moved, from where to where |
| `front/loading-look` | with the home rows' data held back, their empty cards have Refract's look and nothing on screen has one of Stash's blues |
| `front/gpu-gone-falls-back` | on a phone, what a GPU crash does all at once: every WebGL context the page made is lost, the home rows' kept renderers off the page included, and new ones are refused (a preload answers null). Back on the home page every row is Stash's carousel within 8 s, and the next list is Stash's grid. Before the fix every drawn row stayed an empty strip over the near-black background for as long as the page was up: a refused row's failure was cleared by the page's budget reset before it could be recorded (forum report 253) |
| `dock/room-for-plugin-bars` | on a phone, `.top-nav` read the way StashGifs reads it (its `offsetHeight` when fixed, and its distance from the foot when its top is in the lower half) gives the dock's whole footprint (81px at 390x844), `--refract-dock-h` on `:root` reads the same in px, the stand-in bar is invisible and takes no tap, and the dock still takes its own; on a desktop `--refract-dock-h` reads 0px. Before the fix the bar was `display: none`, a plugin read 0 and the dock covered StashGifs' bottom bar |
| `dock/each-page-once` | on a phone, with a hidden second copy of the More sheet in the page and one move with the dock, the dock shows every page once and the same slots as before. Before the fix every route came twice (forum #260: Scenes, Performers, Groups and Tags twice over, then More) |
| `dialogs/select-arrow` | Stash's own Import dialog (Settings, Tasks, Import from file; cancelled, nothing imported): both its selects keep Stash's arrow (a background-image) on Refract's translucent dialog fill. Before the fix Refract's `background` shorthand on every `.form-control` in a modal wiped the arrow from every dropdown in every dialog |
| `toolbar/sort-menu-header` | on /scenes, the sort menu (on a phone opened from the Sort and view sheet's Change row): its Filter header is solid, not Stash's slate `#394b59`, flush with the menu's top and sides, still flush after the list scrolls 160 px under it, and its field sits in the middle of it. On a phone the menu itself is solid with no backdrop blur, the field is 40 px, and filtering to a short list leaves the menu's top where it was. Before the fix: a slate band inside the menu's padding, rows showing above it when scrolled, a 30 px field at the top of a 55 px band, 0.9 glass with a 24 px blur on the phone, and the menu jumping to the middle while filtering |
| `plugins/sfw-switch` | with a stand-in for SFW Switch (its card-picture blur and unblur-on-hover rules in a sheet it switches with `disabled`, its button first in `.navbar-buttons`, recoloured after the switch, the state kept in localStorage `sfw_mode`), on the performer, scene and tag grids and the home rows: switched on without a reload, the card pictures keep 35% or less of their sharpest edges (98th percentile of the step between neighbouring CSS pixels, in the middle of each picture, against the same card before; cards whose measured part is on screen, clear of the phone dock); a card under the pointer gets 45% or more back (desktop); switched off, 85% or more comes back. With its never-unblur style the card under the pointer stays blurred (desktop). A scene page loaded with it on blurs the performers' faces. Before the fix only Stash's own `img`s blurred and every canvas picture stayed sharp |
| `plugins/tabs-their-own` | on a phone, a strip of tabs with a stand-in for Stash Curator's own rules (one row, scrolling sideways) stays one row and its last tab can be brought into view and tapped; a plain strip still wraps |
| `plugins/image-blackout` | with a stand-in for Image Blackout (its rule word for word, its button in `.navbar-nav` adding and removing `<style id="image-blackout-style">`), on the same four grids: switched on, the card pictures keep 25% or less of their edges; the card is still under the pointer in the middle of its picture and the grid's canvas still shows (desktop: with the pointer on the card, whose picture stays hidden); switched off, 85% or more comes back. On the performer page the card's `img` is hidden and the band's photo is `background-image: none`. Before the fix the canvas pictures and the band's photo stayed |
| `plugins/content-banners` | with a stand-in for Content Banners (it takes the first `div.detail-header` on /performers, /studios, /groups and /tags/<id>, adds `content-banners-target`, prepends its layers, retries and follows a new first header, with the plugin's target and layer CSS and a flat #ff00c8 banner): on Refract's performer, studio, tag and group pages the banner sits in the page's band, covers it to 2px, leaves the band's heading on top, and its colour shows at the band's edge; on the performer page the first `.detail-header:not(.sticky)` is still the one under Edit, where Performer Image Search puts its button. Before the fix Refract's pages had no `div.detail-header` and the plugin drew nothing |
| `boot/survives-a-throw` | with initHistory made to throw at boot, the throw is on `window.__refractErrors` as "boot initHistory" and boot() still reaches the rating-system fetch, which stores `refract.ratingSystemType` (1.26.0: boot() stops at the throw and the key never comes back) |
| `groups/covers-stash-cards` | with Refract's canvas lists off, Stash's own group cards take their box from their covers too: wide for mostly landscape, tall for posters, a cover far from its box drawn whole |
| `player/volume-knob` | the volume knob is a round dot centred on the top of the bar, not a missing icon |
| `player/controls-last` | the player's controls stay up 2 s after the last movement (3 s on a touch device), and still go |
| `player/centre-buttons` | back, forward and play in the middle of the picture work, by whichever name this Stash gives its own 10 second buttons, whose pair stays out of the bar; Space still pauses after one is pressed |
| `player/speed-kept` | a speed chosen by key is there on the next scene and in the bar; one set by a script is not kept; the source panel's slider moves by arrow key twice running; at 1x nothing shows |
| `player/extra-keys` | `;` and `'` land in the middle of the frame before and after, `{` and `}` on the markers either side; nothing while typing or with the setting off |
| `player/finger-reach` | on a phone a tap brings a paused video's controls back, and a tap where the hidden bar is presses nothing |
| `player/double-tap` | on a phone two quick taps on the left go back 10 s and three on the right forward 20 s; one tap moves nothing |
| `player/one-press-plays` | with Stash's first source made unreadable, one press of the centre button plays the next one; the button is not under the spinner when a second press is needed |
| `player/phone-fit` | an upright video (the file's size is swapped on its way to the page) has the phone's width; the length shows, the seek line takes a finger on 28 px or more, a caption ends above the bar, the quality panel is inside the player, stays while open and closes at a tap beside it |
| `player/paused-controls` | on a phone, taps on a paused picture keep the bar and the centre buttons together |
| `page/scene-panel-as-left` | the side panel opens folded on the next scene if it was left folded, at its final width from the first frame, and open if it was left open |
| `perf/playback-quiet` | while a scene plays for 2.5 s, Refract makes at most 5 DOM writes outside the player and Stash's scrubber and at most 5 element size reads (1.26.0: about 60 to 170 writes, mostly body class rewrites). Stash's own "Track activity" is off for the check, since the guard would refuse the play it records |
| `perf/nav-flat` | after a warm-up round of five list pages (scenes, galleries, images, studios, performers), two more rounds add at most 2 document listeners and 2 MutationObservers made by Refract (1.26.0: 10 more document click listeners, one per list page visited) |
| `perf/one-webgl-probe` | one page load makes one throwaway WebGL context to find out whether WebGL works, counted as the canvases Refract asks for a WebGL context with no options (1.26.0: 4, one per canvas bundle) |
| `perf/one-config-read` | a load of /performers and then opening Refract's settings section ask Stash for `{ configuration { ui } }` once in all, counted at the page's XHR and fetch (1.26.0: 4 at load and a 5th on opening settings) |
| `weight/pixi-once` | the script Stash serves at `/plugin/refract/javascript` holds Pixi exactly once (counted by `__PIXI_APP_INIT__`, a name only Pixi's source says), and `window.RefractPixi` has every name the four canvas bundles read (1.26.0: 4 copies, one per canvas bundle) |
| `draw/<grid>-grid` | each canvas grid (home rows, performers, scenes, studios, tags, groups, galleries, images) puts pixels on screen: the canvas's own rectangle in a screenshot is not one flat colour (desktop). The page checks see the element and the whole screen; this looks at the canvas |
| `weight/tagger-off` | with the tagger switch off, the script and stylesheet Stash serves hold only the tagger's stub (none of the desks), and the Tagger view of performers, scenes, studios and tags is Stash's own with nothing of the body fetched or put in the page (desktop) |
| `weight/tagger-on` | the switch turned on in Settings, then the four lists opened in Tagger view inside the app: each draws Refract's desk with its stylesheet, and the body's script and stylesheet were each fetched once from `/plugin/refract/assets/pages-tagger/dist/`, with the build's `?v=` hash (desktop) |
| `weight/tagger-setting` | the Refract tagger switch shows in Settings with its label and help, off by default and on once `refract.ownTagger` is stored as `1` (desktop) |
| `plugins/rude-neighbour` | with a badly behaved plugin turned on (below), Refract still draws its home, scene list, scene, performer list, performer and group pages and its top bar, and nothing throws |
| `writes/summary` | lists the writes the guard let through |

### What fails every check

After each check the runner looks at the page and fails the check, even
if its own test passed, when any of these happened while it ran:

- a console error or an uncaught exception (`NOISE` in
  `smoke/harness.mjs` lists the few browser messages that are not
  Refract's and are ignored, among them Firefox's "downloadable font:
  download failed" with the aborted-load status only, which it logs when
  a check leaves a page before its fonts arrive; a missing font still
  fails, as a failed request);
- a write the guard refused;
- an error Refract caught and carried on from. Refract's own `try {}
  catch {}` blocks around its page work (`runAll` and the other watchers)
  write each one to `window.__refractErrors` (where it threw, the message,
  the first line of the stack; 50 at most, nothing on the console). The
  suite reads that list. `SWALLOWED_OK` in `smoke/harness.mjs` is the
  allowlist, and every entry must say why in a comment. Its one entry is
  the throw `boot/survives-a-throw` causes on purpose;
- more than 2 "ResizeObserver loop" reports on one page (`RO_LOOPS_PER_PAGE`).
  One or two can happen while a page lays itself out; more means
  something resizes in a loop.

A check also fails when the browser does not answer one command within
60 seconds (`ANSWER_MS` in `lib/browser.mjs`). Firefox has dropped the
answer to a page script right after a navigation (its log says "argument
is not a global object"), and without the limit the run waited for good.
The tab may not answer again, so the next check gets a new tab, and the
failure says so.

### A new browser's first page

Stash keeps its sidebar and view settings in the browser's IndexedDB
(the localforage library, a database called `localforage`), and a
browser's first page makes that database: two version upgrades, 0.3 to
1.5 s with a profile on disk. Chromium keeps the page it leaves in its
back-forward cache, frozen. If that happens in the middle of an upgrade,
the upgrade never finishes and every later page of the server waits on
the database: Stash's list pages draw nothing at all (`.main` empty, no
spinner, no error), Refract on or off. A person does not leave their
first page that fast; a script does. So the runner, and `page/scenes-cold`
for each of its new browsers, waits for the database (`storeReady` in
`smoke/harness.mjs`) before leaving the first page. Firefox did not show
it.

Refract 1.30.0 made that window much longer: a home row's first canvas
holds the main thread in one piece (about 3 s here, with SwiftShader),
and it started while the database was being made, so the upgrade waited
for it. Left at a random point in its first 1.5 s, a first
home page blanked the next /performers 19 times in 30 with Refract 1.30.0
and 6 in 30 with Refract off. Refract's renderers now wait for the
database before their first context (`stashStoreMade` in
`grid/src/webgl.ts`), and `page/cold-first-canvas` leaves home the moment
that first canvas goes in, which is no longer inside the window.

The page checks also take a screenshot and fail if the whole screen is
one flat colour (an opaque layer over everything, or nothing drawn). The
scrollbars are left out of that reading: they are drawn beside the page,
so a layer over the page never covers them.

"Can be seen" (`__vis` in `smoke/harness.mjs`) means laid out, inside the
window, and on top at one of five points across it: an element under an
opaque overlay does not count. A canvas grid is under its own row of
click targets, so for those the click targets count as the grid.

### The fake scraper and stash-box

`lib/fakes.mjs` runs one small HTTP server on 127.0.0.1 for each browser's
Stash and installs, in that Stash's scratch folder only:

- "Smoke Scraper", a script scraper (`fixtures/refract-smoke-scraper/relay.mjs`
  posts what Stash sends to the server and prints the answer) for a
  performer by name, by fragment (the read of a chosen result) and by
  link (any address with `smoke-scraper.test` in it).
- "Smoke Box", a stash-box at the server's `/graphql` with a dummy key,
  answering `searchPerformer` and `findPerformer` in the shape Stash's
  stash-box client reads.
- The tagger settings a Stash keeps once it has a stash-box, so Stash's
  scene lists do not try to save them during a check.

The records are awkward on purpose: dates with no day, a height and a
weight as text ("5' 7\"", "121 lbs", "170 cm"), a country by name,
aliases that repeat the name or differ only in capitals, tags the
library has in other capitals and tags it lacks, several pictures (PNGs
the server makes, so the checks can compare bytes), links the performer
already has, empty and missing fields. "Broken Search" fails on both
sources (the stash-box answers 503), "Nobody Here" finds nothing, reading
"Vera Lindqvist" fails, one link reads as nothing and another fails
(the checks add a third that no scraper claims). The checks get the server as `ctx.fakes`: its address, the
records and the pictures' bytes.

### The fake plugins

`fixtures/refract-smoke-nav` adds a drop-down and a toggle to Stash's top
bar, as most menu plugins do. It is on for every check.

`fixtures/refract-smoke-dateinput` patches Stash's `DateInput` (an
`after` patch, as a date-picker plugin would) to draw a hidden marker
beside it. It is on for every check; `edit/borrowed-dateinput-patched`
looks for the marker on Refract's Edit page, which proves the page uses
Stash's own component and so picks up other plugins' patches.

`fixtures/refract-smoke-rude` breaks the rules on purpose, as real plugins
have: an `instead` patch that never calls the rest of the chain (on
ExternalLinkButtons), the scene page thrown away and mounted again every 3
seconds, an extra row on the home page, and a button put into the navbar
by hand outside the slot plugins are meant to use. It is installed but
off; `plugins/rude-neighbour` turns it on for itself and off again.

## Adding a smoke check

A check is an object in one of the files in `smoke/checks/`:

```js
export const myCheck = {
    id: "area/what-it-proves",       // what --only matches and the output prints
    title: "one line for people",
    vp: ["desktop", "phone"],        // which viewports it runs in
    async run(ctx) {
        await ctx.goto("/performers");
        await ctx.waitFor(`!!document.querySelector(".performer-card")`, 10000, "a performer card");
        const n = await ctx.ev(`document.querySelectorAll(".performer-card").length`);
        if (n < 2) throw fail(`only ${n} cards`);   // fail() from ../harness.mjs
        return `${n} cards`;                        // the PASS line's reason
    },
};
```

Add it to that file's default export (or to `CHECKS` in `smoke/run.mjs`
for a new file). What `ctx` gives you (see `smoke/harness.mjs`):

- `ctx.goto(path)` opens a page and waits for Refract to start. Start
  every check with it: a check must not depend on where the one before
  it left off, so that `--only` can run any of them alone.
- `ctx.waitFor(expr, ms, what)` waits for a page expression to be true, and
  fails with "timed out waiting for <what>". `ms` is scaled to the machine.
- `ctx.settle()` waits until the page stops changing (no DOM change, no
  new request) for a moment. Use it, or `waitFor`, instead of a pause.
- `ctx.frames(n)` waits for the page to draw n frames.
- `ctx.notBlank(what)` fails if the screen is one flat colour.
- `ctx.otherDevice(async (page) => ...)` runs code in a tab with its own
  storage and cookies, as a second device would be.
- `ctx.ev(expr)` runs an expression in the page and returns its value
  (plain data only, not elements).
- `ctx.page.click(x, y)`, `tap`, `key`, `mouse`, `drag` send real input.
- `ctx.settings({ key: value })` sets Refract settings (null removes one);
  put things back in a `finally`.
- `ctx.permit(field, id)` lets the page send one mutation `field` for the
  record `id` (see "What it will never do"); `ctx.unpermit()` takes the
  permits back, and `ctx.captured()` returns the permitted writes since
  the last call (`{ field, id, variables, at }`). Only for records the
  check made itself. `ctx.permitNew(field, name)` permits one create by
  its exact name.
- `ctx.fakes` is the fake scraper and stash-box (see above).
- `ctx.ids` holds the library's ids (`performerCardPics`, `studioNetwork`, ...).
- `ctx.vp` and `ctx.browser` say where it runs.
- `JS.visible` is a snippet that defines `__vis(el, scope)`, true when the
  element is laid out, in the window and not covered (`scope` is what
  may cover it and still count, `__scopeOf(el)` for canvas grids), and
  `__laid(el)`, true when it is only laid out.

After every check the runner also fails it on the problems listed under
"What fails every check", so a check only needs to prove its own point.

## The unit tests

| File | Covers |
| --- | --- |
| `unit/topbar-store.test.mjs` | the bar's saved order: the line and the right side, caps (160 keys, 40 kept for later, 40 aliases), damaged data, aliases, moving from the old nav order key |
| `unit/icons-weight.test.mjs` | how much a heavy icon shrinks (`scaleFor`), the icon hash and signature |
| `unit/dom.test.mjs` | `cleanSvg` and `harvest`, in headless Chromium on a blank page (no Stash) |
| `unit/cardpics.test.mjs` | card-picture crop geometry, the stored-field contract, face anchor and largest-card size |
| `unit/scenecode.test.mjs` | the Scene code's placement on both canvas scene cards: reading its body classes, which place draws it, the card link's words, the title room after the code, and the code pill's width beside the performer circles |
| `unit/age.test.mjs` | a performer's age, as the canvas cards and the profile read it: whole years to today, stopped at a death date, partial dates read the way Stash reads them, nonsense giving no age, and refract.js's copy answering the same |
| `unit/sash.test.mjs` | the tier sash on the canvas cards: Perfect's is the rainbow and Legendary's runs pink, blue, purple on both tier tables, the other tiers are their one colour, Perfect's letters are a rainbow on a performer card only, and the performer grid, the scene grid and the home rows all paint it through the one painter |
| `unit/guard.test.mjs` | the smoke suite's write guard: what it lets through, the ways past the old guard (a second mutation, the allowed text in a comment), strings, fragments, directives, and the guard running in a sandbox page; a permit lets through only its own field and record (not a second write, an inline input, a directive, a second argument, a fragment spread, a null input or an input with no id), and the page keeps a permitted write's variables |
| `unit/edit-model.test.mjs` | the Edit page's model: the sheet's starting values from a performer, what counts as a change (not whitespace, empty rows or tag order), custom fields as `partial` and `remove` only (never `full`, never the card picture fields), the update input holding only changed fields with clears and the picture, and a scrape filling the sheet (a stash-box replaces only its own stash ID); a scraped height or weight in its unit (cm, m, feet and inches, kg, stone, pounds), aliases without the name or repeats, and matched tags under the library's names; which custom values have several lines and keep their line ends when edited; the lists at save (`rebaseLists`): the author's own additions, removals and renames (capitals only included) laid over the server's aliases, links, tags and stash IDs, a list that comes out as stored left out, a list nobody else touched sent as typed, and an alias equal to the new name or a repeat dropped |
| `unit/browser-answer.test.mjs` | the browser driver's answer limit: a command with no answer fails and is counted (so the runner opens a new tab), an answer or an error in time is passed on and never counted |
| `unit/create-data.test.mjs` | the scrape reads' words: a stash-box's failure as Stash passes it on (JSON) put in words, other errors left alone, and a link sent only when a scraper's URL pattern claims it |
| `unit/png.test.mjs` | the flat-screen reading behind `ctx.notBlank`: one colour, a page with something on it, a black layer beside a scrollbar |
| `unit/pixi.test.mjs` | the shared Pixi: refract.yml lists `pixi/dist/refract-pixi.js` before the four canvas bundles, Pixi's marker is in the listed scripts once (in that file), the four dists read `window.RefractPixi`, and every package and lock pins the same pixi.js |
| `unit/tagger-body.test.mjs` | the tagger's stub and body: refract.yml lists only the stub's script (no tagger stylesheet, no body file), both body files are in `pages-tagger/dist`, the stub carries the hash of the body it was built with, and the desks are in the body, not the stub |
| `unit/css.test.mjs` | every file `refract.yml` lists exists; every stylesheet has rules and its braces pair up, comments and strings left out (an emptied or cut-short file; Stash serves the stylesheets as one response, so a lost file is not a failed request) |
| `unit/strip-comments.test.mjs` | the comments the publish workflow takes out (release/strip-comments.mjs, also run on what the smoke suite installs): refract.js keeps every token and the stylesheets every rule and value, none of either's comments is left, strings, regular expressions, templates and addresses that look like comments stay, and what cannot be removed safely is refused |
| `unit/group-covers.test.mjs` | how a group list picks its box shape (`grid-entities/src/coverShape.ts`), with a stand-in window, storage and image loader: which covers fill the box, majority and tie, Stash's default picture left out, list keys and pages, a decision from remembered covers with nothing fetched, a decision from the first covers to answer, the order of the fallbacks when none do, the wait never shorter than the canvas's start, a later page keeping the list's shape, and the first twelve covers kept for the grid |

`unit/lib/ts-hooks.mjs` lets Node import the `.ts` sources directly (it
adds the missing `.ts` to imports, and `?expose=a,b` exports names a file
keeps to itself). `unit/lib/bundle.mjs` turns a few `.ts` files into one
script for the browser tests. Neither is a general tool: they handle what
these sources use and fail loudly otherwise.

A test marked `todo` is a known bug the test found; it prints but does not
fail the run. Remove the `todo` once the bug is fixed.
