# empty-card build log

A performer card with all four stat pills empty, and the Name element hidden
in the customiser, was reported as "everything disappears, including the
accent and the card's chrome".

Branch `empty-card`, worktree `C:\Users\ethork\Projects\stash-refract-emptycard`,
based on `entity-pages` at ae3f356.

## Environment

- Stash v0.31.1 on this box, the theme's own deploy dir holding the 1.25.0
  candidate. This lane never wrote to `C:\Users\ethork\.stash\plugins\refract\`.
- Probe: a private copy of `tools/measure/probe.js` + `stamped.sh` under this
  session's scratchpad, retargeted from port 9223 to **9245**, `PROBE_LANE=empty-card`,
  the write guard (`pre-guard.js`) on every run, every setting seeded
  explicitly. The copy adds the owned-grid lane's `PROBE_GL=swiftshader`
  switch, because headless Chrome can come up with no WebGL at all and a
  canvas grid that falls back looks exactly like the bug under investigation.
- Build fingerprint at the time of the before-matrix: `af8f76128f0d`. The
  three files this lane touches were byte-identical (with `\r` stripped)
  between the worktree and the deploy dir before any measurement, so the
  before-numbers describe this branch's own base.

### Seeding, and the trap in it

A plain `localStorage.setItem` seed does not survive. refract.js pulls the
server UI config a beat after boot and writes every `REFRACT_SYNC_KEYS` value
back over localStorage; the user's real config has `refract.pcHideName = "0"`,
so the first run seeded "hide the name", got the pull, and measured the name
SHOWN. Nothing in the numbers said so: the tell was the body class, which
carried no `refract-pc-hide-name`.

The seed therefore LOCKS its keys: it wraps `getItem` / `setItem` /
`removeItem` on `Storage.prototype` so exactly those keys always read the
lane's value and never take a write. Every run asserts the body class it
asked for. Nothing reached the server: after the whole matrix, the `refract`
object in `{ configuration { ui } }` held no `refract.webglPerformerGrid`, no
`refract.ownFrontPage`, and `refract.pcHideName` was still the user's `"0"`.

## Reproduction

The state: `findPerformers` with `scene_count: 0`, `rating100: IS_NULL`,
`o_counter: 0`, `birthdate: IS_NULL` returns **61** performers on this
library. Rather than filter the list view, the surface is
`/performers?sortby=scenes_count&sortdir=asc&perPage=40`, which puts
all-empty performers and performers with exactly one stat on the same page,
in the same build, in the same screenshot:

| Card | Stats | Country |
|---|---|---|
| AIKA | age only | Japan |
| Ainara Reina | rating (Gold) | Spain |
| Alehia | **none** | none |
| Alejandraherrera18 | **none** | none |
| Alekscole | age only | none |
| Alice Grylls | **none** | **France** |

Shot: `shots/before-performers-1440-dark.png`.

## What was actually wrong

Two separate things, and only one of them is a bug.

### 1. The bug: a country plus no stats threw, and took the name with it

`initPerformerCards` builds the stat strip in a detached `row`, then appends
it to the chin only when a pill has a value:

```js
if (anyStat || wantsQuery.length) { section.appendChild(row); }
```

and later inserts the country caption above it:

```js
section.insertBefore(countryWrap, row);
```

When no pill has a value, `row` is not a child of `section`, and
`insertBefore` throws `NotFoundError`. Verified directly in the page rather
than inferred: the probe ran the same two-node call on detached elements and
got `NotFoundError: Failed to execute 'insertBefore' on 'Node': The node
before which the new node is to be inserted is not a child of this node.`

Everything below that line belongs to the same card build:

- the name banner (`if (titleEl) { ... }`),
- the first `refit()`,
- the `ResizeObserver` that re-fits on zoom and grid reflow,
- hiding Stash's own `hr` and `.card-popovers`.

`runAll()` wraps each injector in `try/catch`, so the throw is silent. Cards
later in the same pass are picked up on the next observer tick, so the visible
cost is confined to the offending card, permanently.

Measured, all nine cells of the matrix, before:

| Card | banner | country |
|---|---|---|
| Alice Grylls (country, no stats) | **ABSENT FROM DOM** | **ABSENT FROM DOM** |
| Alehia (no country, no stats) | present | n/a |
| Alekscole (one stat) | present | n/a |

It is not the customiser's doing. With the Name element SHOWN
(`refract.pcHideName = "0"`) Alice Grylls still reported `banner ABSENT`. The
gate is CSS; the loss is JS.

Shot: `shots/before-card-country-crash.png` (no name, no "France").

This is the third subtree this exact error has cost the theme. The other two
are written up in refract.js beside `refractPhCard` and the edit-mode state
bar, both about React reconciliation; this one is about our own node. The cure
is the same in all three: append when there is nothing to insert before.

### 2. Not a bug: the card with nothing on it

For a performer with no country either, the card really is just the picture,
and that is the theme's own decision. The Name element's entry in `CARD_ELEMS`
says so: "Hidden, the card is a pure picture, which is a legitimate wall."

The perceived loss of "the accent and the card's chrome" is the stat strip
itself. Measured side by side, the card's own chrome is IDENTICAL between an
all-empty card and one with a single stat:

| | Alehia (nothing) | Alekscole (age 31) |
|---|---|---|
| card | 273.19 x 408.78 | 273.19 x 408.78 |
| image | 271.19 x 406.78 | 271.19 x 406.78 |
| box-shadow | `rgba(0,0,0,.25) 0 4px 24px` | `rgba(0,0,0,.25) 0 4px 24px` |
| border colour | `rgba(255,255,255,.12)` | `rgba(255,255,255,.12)` |
| `::before` / `::after` | `content: none` | `content: none` |
| flip tab | 27 x 40 | 27 x 40 |
| favourite | 50.39 x 50.39 | 50.39 x 50.39 |
| placeholder recolour filter | present | present |

Shots: `shots/before-card-all-empty.png`, `shots/before-card-one-stat.png`.

**There is no tier ribbon or neon to restore.** The rating pill and the tier
are set in the same branch of `initPerformerCards`: a card is tiered only when
its rating parses above zero, and a rating above zero is a pill with a value.
So "all four empty" implies unrated implies untiered, and the plain shadow is
the correct chrome for that card. The tier floor is a settled decision.

### The chin already collapses cleanly

In playing-card mode the chin is `position: absolute; bottom: 0`, transparent,
`border-top: none`, `box-shadow: none`, `pointer-events: none`. With nothing
in it, it is 16.78px of padding (8.4 top + 8.4 bottom) around nothing. It
paints nothing and it takes nothing:

| card | chin | visible children | hit test 4px / 10px / 20px up from the card's bottom |
|---|---|---|---|
| Alehia (nothing) | 16.78 | none | `img.performer-card-image` / same / same |
| Alice Grylls, fixed (country only) | 26.86 | `stash-perf-country` | (behind the floating pager at this viewport) |
| Alekscole (strip) | 58.89 | `stash-perf-stats` | image / `div.stash-perf-stats` / same |

The empty chin does not intercept a single pixel of the card's own image link,
and the card's height is the image's because the chin is out of flow.

**Decision: no rule added to collapse the padding.** The only selector that
could express "this chin holds nothing visible" is a `:has()`, and CLAUDE.md's
open issue names `:has()` churn across this exact grid as the driver of the
playing-card scroll problem, with one JS-marker attempt already tried and
reverted for breaking scrolling outright. A marker class would also be a
second reader of a question the body classes already answer, which section 6.1
is explicit about. Sixteen invisible, non-interactive pixels are not worth
either. What "took the rest with it" was the throw, not the chin.

## The fix

`a9e019d` - refract.js.

```js
if (row.parentNode === section) {
    section.insertBefore(countryWrap, row);
} else {
    section.appendChild(countryWrap);
}
```

The caption stays above the strip when there is one, and is the chin's last
child when there is not, which is the same place it lands either way.

The same commit states the strip rule once, beside `anyStat`, so the other
card surfaces can cite it instead of re-deriving it.

### Verified

The change is inside `initPerformerCards`, a closure in refract.js's IIFE, so
it cannot be patched by name from a prescript, and this lane does not deploy
`refract.js`. It was measured instead through a stand-in prescript that
narrows `Node.prototype.insertBefore` to the one call's exact shape (reference
node carries `stash-perf-stats`, and its parent is not the node being inserted
into) and appends instead. That reproduces the committed behaviour at that
call site and nowhere else; every other insertBefore keeps the native throw.

Nine cells, before and after, `refract.pcHideName = "1"` except the last:

| cell | Alehia | Alice Grylls before | Alice Grylls after | Alekscole |
|---|---|---|---|---|
| playing card 1440 dark | chin 16.78 | chin 16.78, no banner, no country | **chin 26.86, banner, country** | chin 58.89, strip |
| playing card 1440 light | chin 16.78 | chin 16.78, no banner, no country | **chin 26.86, banner, country** | chin 58.89, strip |
| playing card 390 dark | chin 16.78 | chin 16.78, no banner, no country | **chin 26.86, banner, country** | chin 47.52, strip |
| playing card 390 light | chin 16.78 | chin 16.78, no banner, no country | **chin 26.86, banner, country** | chin 47.52, strip |
| Minimal flourish 1440 dark | chin 16.78 | chin 16.78, no banner, no country | **chin 26.86, banner, country** | chin 58.89, strip |
| Classic 1440 dark | chin 51.94 | chin 51.94, no banner | **banner built** | chin 51.94, strip |
| Classic 1440 light | chin 51.94 | chin 51.94, no banner | **banner built** | chin 51.94, strip |
| Classic 390 dark | chin 31.78 | chin 51.94, no banner | **banner built** | chin 51.94, strip |
| playing card 1440 dark, name SHOWN | banner 203.39 x 33.25 | no banner at all | **banner 203.39 x 33.25** | banner 203.39 x 33.25 |

In Classic the banner and the caption are `display: none` by that mode's own
rules; what the fix restores there is that they are BUILT, so switching card
style no longer leaves a card permanently without them.

Unchanged in every cell: card 273.19 x 408.78 (171.11 x 255.66 at 390), image
271.19 x 406.78, flip tab 27 x 40, favourite 50.39 x 50.39, no horizontal
overflow.

Shots: `shots/after-performers-1440-dark.png`,
`shots/after-performers-390-dark.png`.

## The strip rule, written down

> A pill with no value is drawn dim with a dash. A strip on which NO pill has
> a value is not drawn at all.

A dash says "this performer has no age", which is information. Four dashes say
nothing, and cost the card a 42.11px band to say it. The theme has done this
since `buildPerformerStats` was written (`anyStat`), and `refractFlushFrontFill`
applies the same rule a beat later for query-sourced pills, removing a strip
that turned out to hold nothing. Kept, and now stated in one place.

## The grids

`fdc83fd` - `grid/src/plate.ts`, plus both dists.

`pages-front/` imports `bakePlate` from `grid/src/plate.ts`, so the WebGL
performer grid and the home rows are one implementation. It drew four pills
always. The owned-grid build log records the reasoning ("The stat strip has
FOUR pills always, including the ones the performer does not have, drawn dim
with a dash. The POC dropped absent chips") - correct about the pills,
calibrated against performers who all had at least one value, so the
all-empty case never came up.

```ts
const pills = cfg.hideStats ? [] : pillsFor(p, cfg)
if (pills.some((q) => !q.empty)) {
  stripTop = drawPills(ctx, pills, color, bright, w, h)
}
```

`stripTop` falls through to the value the `hideStats` branch already leaves,
which is where the DOM puts the country when the strip is not in the chin.
Removing the element and hiding it land in the same place, because the chin is
a flex column and both take the strip out of flow: measured, 26.86px chin with
the caption alone either way.

`npm ci`, `tsc --noEmit` clean and `vite build` clean in both folders. Both
dists carry the guard (`some(m=>!m.empty)` and `some(p=>!p.empty)` after
minification) and are committed with the source. The dist CSS files show as
modified with no content change; that is a line-ending mark only.

### Verified live, under this lane's own keys

Two dev plugins, each loading only its own bundle, neither of them the theme's
deploy dir:

```
C:\Users\ethork\.stash\plugins\refract-emptycard-grid-dev\   (dist/refract-grid.js + .css)
C:\Users\ethork\.stash\plugins\refract-emptycard-front-dev\  (dist/refract-front.js + .css)
```

Stash loads the theme's `refract` plugin first and these after, so their
`patch.instead` registration runs first and `next` is the theme's; the pixels
settle it either way, because only the new build can draw a strip on one card
and none on its neighbour.

`/performers?sortby=scenes_count&sortdir=asc&perPage=40`, dark,
`refract.webglPerformerGrid = "1"`, name hidden:

| | 1440 | 390 |
|---|---|---|
| grid root | present | present |
| native `.performer-card` | 0 | 0 |
| cardW / cols / live cards | 273.20 / 5 / 20 | 171.10 / 2 / 12 |
| signature | `t--s-N---` | `t--s-N---` |
| Alehia, Alejandraherrera18 | **no strip** | **no strip** |
| Alekscole (age 31) | four pills | four pills |
| Alice Grylls | country caption alone, no strip | - |

Home page, `refract.ownFrontPage = "1"`: the "Recently Added Performers" row
was advanced four arrow clicks to card index 12 (offset 3480, pitch 290, step
3), which brings Mia Bailey (Australia) and Anna Beggion (Colombia) into view.
Both are all-empty; both draw their country caption alone with no strip, while
their neighbours with an age keep four pills.

Shots: `shots/after-webgl-grid-1440-dark.png`,
`shots/after-webgl-grid-390-dark.png`, `shots/after-home-row-1440-dark.png`.

Both dev plugins were REMOVED and `reloadPlugins` run at the end of the lane:
they shadow bundles the theme already ships, so leaving them enabled would
have put this lane's build under the nine reviewers measuring the 1.25.0
candidate without anything in their output saying so. Recreate with the two
folders above, a manifest listing only `dist/refract-<name>.js` and its CSS,
and `mutation { reloadPlugins }`.

## Two things for the overseer

1. **The performer PAGE card does not follow the strip rule.** `refractPhCard`
   builds a pill for every slot regardless of value and only hides the strip
   when the slot LIST is empty, so a performer with nothing gets four dashes
   there while her grid card gets none. It is the same surface in the user's
   eyes and it is `08` / entity-pages territory, so this lane did not touch it.
2. **The WebGL grid draws Stash's default silhouette in white**, where the DOM
   card recolours it to the accent with an SVG `feFlood` filter on the image.
   Visible on any performer with no picture (`shots/after-webgl-grid-1440-dark.png`,
   cards three and four of the top row). Pre-existing, unrelated to this
   change, and the more visible for it now that those cards carry nothing else.

## What the lane template got wrong for this lane

The template says to seed a setting flag with `localStorage.setItem` in a
prescript. That is not sufficient for any key in `REFRACT_SYNC_KEYS`: the
server pull lands after boot and overwrites it, silently, and the run reports
plausible numbers for the wrong state. Lock the key rather than set it, and
assert the body class the seed was supposed to produce.
