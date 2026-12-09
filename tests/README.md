# Refract tests

Two kinds of test live here, and none of it ships: publishing copies only
the files `.github/workflows/sync.yml` lists, and `tests/` is not one of them.

- **Smoke suite** (`smoke/`): starts its own Stash on a made-up library,
  installs Refract and a fake plugin into it, and drives headless Chromium
  and headless Firefox through the pages and features that have broken
  before. About 3 minutes for both browsers (they run side by side).
- **Unit tests** (`unit/`): the small pure parts of the bundles (the top
  bar's saved order, icon cleaning and weights, which key each nav item
  gets, the card-picture maths). About 1 second.

## Running them

From the repo root:

```sh
npm --prefix tests run unit          # unit tests
npm --prefix tests run smoke         # smoke suite, both browsers
node tests/smoke/run.mjs --browser chromium
node tests/smoke/run.mjs --only topbar/,performer/
node tests/smoke/run.mjs --rev d194a99     # test an old commit, not the working tree
node --test tests/unit/dom.test.mjs        # one unit test file
```

Smoke options:

| Option | What it does |
| --- | --- |
| `--browser chromium\|firefox\|both` | which browsers (default both, side by side) |
| `--rev <commit>` | install that commit's Refract instead of the files on disk |
| `--only a,b` | run only checks whose id contains one of the words |
| `--keep` | leave the run's Stash folder in `~/.cache/refract-tests` to look at |
| `--rebuild-library` | throw the placeholder library away and make it again |

The smoke suite installs the bundles' built `dist/` files as they are on
disk (or in the commit, with `--rev`). Build a bundle first if you changed
its source.

Each check prints one line, PASS or FAIL with a reason. At the end comes a
summary, and the exit code is 1 if anything failed. A failed check saves a
screenshot under `tests/out/<time>/` (ignored by git).

### What it needs

- Node 22.18 or newer (it runs the TypeScript sources directly, no build).
- A Stash binary at `~/.local/bin/stash` (or set `REFRACT_TEST_STASH`).
- ffmpeg and ffprobe in `/usr/bin`.
- Chromium at `/usr/bin/chromium` (or `REFRACT_TEST_CHROMIUM`).
- Firefox at `~/Apps/firefox-developer-edition/firefox` (or
  `REFRACT_TEST_FIREFOX`). It always gets its own empty profile and
  `--no-remote`, so it never touches a profile in use.
- Scratch space in `~/.cache/refract-tests` (or `REFRACT_TEST_CACHE`).

No npm packages. Nothing is installed.

### What it will never do

- Touch your own Stash. Every run starts a new Stash on a free port, with
  its own database copied from the placeholder library, and deletes it at
  the end. The code refuses any folder that is not under a
  `refract-tests` scratch folder, and refuses `~/.stash`.
- Let a page write. Every page loads with a guard (`lib/guard.mjs`) that
  refuses every GraphQL mutation and every request that is not a GET,
  except saving Refract's own settings (`configureUISetting` with key
  `refract`). Refused writes fail the check that caused them. The first
  check, `writes/guard-works`, proves the guard holds; the last,
  `writes/summary`, lists what was let through.
- Use more than the background cores: everything it starts runs on cores
  8-15 and 24-31.

## The placeholder library

Built once into `~/.cache/refract-tests/library-v<N>` (about 25 MB, about
10 seconds) and reused. Every picture and clip is drawn by ffmpeg from its test patterns,
so `lib/library.mjs` alone makes the same library again. It holds 20 short
clips, 15 pictures in 3 galleries, and made-up performers, studios (with a
parent network), tags (with parents) and two groups (one with front and
back covers), all with ratings and dates. Some performers carry Refract's card
picture fields (`refract_front`, `refract_back`) and one carries
Ascension's `hotornot_stats`.

If you change the recipe, bump `RECIPE` in `lib/library.mjs`; the old
library is then rebuilt on the next run.

## What the smoke suite checks

Desktop is 1600x1000; phone is 390x844 with touch (Chromium) or just the
size (Firefox, which has no touch emulation over its remote protocol).

| Check | What it proves |
| --- | --- |
| `writes/guard-works` | a mutation by fetch and by XHR is refused and never reaches Stash |
| `page/<name>` | home, scene list and page, performer list and page, studio, tag, group, galleries, images, settings and New performer load with no exceptions, no console errors and no failed requests, and their main part shows (desktop and phone) |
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
| `topbar/phone-dock` | on a phone there is no top bar and the dock shows |
| `performer/no-raw-fields-*` | the card-picture fields never show as raw text on the performer page, while other plugins' fields still list |
| `performer/card-picture-tiles` | the Front and Back tiles show, the sheet opens with focus inside, Escape closes it |
| `performer/first-flip-shows-back` | the first flip of a performer card shows a back, not a blank (desktop click and phone tap) |
| `settings/accent` | the Refract section renders, an accent swatch sets its body class and the default takes it off |
| `settings/ascension-switch` | the Ascension history switch shows when performers hold its data, even with Ascension not installed |
| `lite/canvas-pages-rest` | in lite mode the canvas pages (home, performers, studios) stop drawing once the page is still |
| `writes/summary` | lists the writes the guard let through |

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

- `ctx.goto(path)` opens a page and waits for Refract to start.
- `ctx.waitFor(expr, ms, what)` waits for a page expression to be true, and
  fails with "timed out waiting for <what>".
- `ctx.ev(expr)` runs an expression in the page and returns its value
  (plain data only, not elements).
- `ctx.page.click(x, y)`, `tap`, `key`, `mouse`, `drag` send real input.
- `ctx.settings({ key: value })` sets Refract settings (null removes one);
  put things back in a `finally`.
- `ctx.ids` holds the library's ids (`performerCardPics`, `studioNetwork`, ...).
- `ctx.vp` and `ctx.browser` say where it runs.
- `JS.visible` is a snippet that defines `__vis(el)`, true when the
  element is really on screen.

After every check the runner also fails it on any console error or refused
write, so a check only needs to prove its own point.

## The unit tests

| File | Covers |
| --- | --- |
| `unit/topbar-store.test.mjs` | the bar's saved order: the line and the right side, caps (160 keys, 40 kept for later, 40 aliases), damaged data, aliases, moving from the old nav order key |
| `unit/icons-weight.test.mjs` | how much a heavy icon shrinks (`scaleFor`), the icon hash and signature |
| `unit/dom.test.mjs` | `cleanSvg` and `harvest`, in headless Chromium on a blank page (no Stash) |
| `unit/cardpics.test.mjs` | card-picture crop geometry, the stored-field contract, face anchor and largest-card size |

`unit/lib/ts-hooks.mjs` lets Node import the `.ts` sources directly (it
adds the missing `.ts` to imports, and `?expose=a,b` exports names a file
keeps to itself). `unit/lib/bundle.mjs` turns a few `.ts` files into one
script for the browser tests. Neither is a general tool: they handle what
these sources use and fail loudly otherwise.

A test marked `todo` is a known bug the test found; it prints but does not
fail the run. Remove the `todo` once the bug is fixed.
