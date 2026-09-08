# scenegrid-hosts build log

The scene grid's last gap: the hover lists behind a card's counts. 1.25.0 ships
the canvas grids on by default only when everything the DOM card does is done
on the canvas, and after scenegrid-tilt this was the only clause left in
`knownGaps`.

Branch `scenegrid-hosts`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridhosts`, based on
`entity-pages` at 230c8a4. Bundle: `grid-scenes/` only. `layout.ts` untouched.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only. Every run carried `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, exactly one locked seed
  (`pre-webglSceneGrid-on.js` / `-off.js`) and this lane's `pre-mine-wins.js`.
- The theme's deploy directory was never touched. Every run printed the same
  deploy fingerprint, `9adb44f2c2e2`.
- **One dev plugin, `refract-zzz-sghosts-dev`**, carrying
  `refract-scenegrid.js` and `refract-scenegrid.css` and nothing else. Its id
  sorts after `refract` and after both other lanes' dev plugins present on this
  box (`refract-zz-egtilt-dev`, `refract-zzz-fadopt-dev`), so Stash loads it
  first. `swap.sh old|new` puts either build in it, so before and after go
  through the same door; `old` is `grid-scenes/dist` exactly as committed at
  230c8a4, verified byte-identical to the commit before the first measurement.
- `pre-mine-wins.js` keeps the `SceneCardGrid` registration whose
  `patch.instead` call stack names this lane's dev plugin and drops the rest.
  Every canvas run in this log printed
  `{"dropped":1,"kept":1,"sources":["refract-zzz-sghosts-dev KEPT","unknown dropped"]}`.
- Probe port 9256, `PROBE_LANE=scenegrid-hosts`, a private copy of `probe.js`
  and `stamped.sh` with 9223 changed to 9256 and nothing else.
- The user's live card configuration, read off the body:
  `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`, `refract-minimal-cards`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-cb-tray-off`. Dark, not lite.
- **No writes escaped.** See the closing section.

---

## 0. What a Refract scene card's hover lists actually are

The brief named "the performer popup and the tag popover on the scene card,
and any other count Stash's scene card gives a popover on this instance". The
answer to the last clause is **none**, and it changed the shape of the work.

**The theme hides Stash's own popover row on every scene card.**
`08_misc_mid.css:3299`, under the comment "Hide native card popovers -
performers shown as circles, tags shown in our badge":

```css
body.stash-liquid-glass .scene-card .card-popovers { display: none !important; }
```

Read off the live page rather than the source: `.card-popovers` on card 0 of
`/scenes` computes `display: none`, its four children
(`tag-count`, `performer-count`, `count-button increment-only`,
`other-copies extra-scene-info`) all measure `0 x 0`, and a CSSOM walk over
every sheet finds that rule beating both `.card-popovers { display: flex }`
from Stash's own stylesheet and `body.stash-liquid-glass .card .card-popovers
{ display: flex }` from the theme's.

So Stash's `HoverPopover` never opens on a Refract scene card. Ten pointer
positions across card 0 at 1440, a real pointer at each, every visible
`.hover-popover-content`, `.tooltip`, `[role=tooltip]`, `.popover` and both of
the theme's portals collected after each:

| pointer on | what opens on the theme's DOM card |
|---|---|
| the gutter | nothing |
| the card body | nothing |
| **a performer circle** | **`.refract-performer-name-tooltip-portal--card`** |
| the O pill | nothing (a native `title`, "9 O") |
| **the tag pill** | **`.refract-tag-popup-portal`** |
| the duration pill | nothing |
| Advanced Rating's button | nothing |
| the title | nothing |
| the studio logo | nothing |
| the rating banner | nothing |

`document.querySelectorAll('.hover-popover-content').length` was **0** at every
one of the ten, including with the tag chip open.

**So the two lists are the theme's own, and both are portalled to `body` by
refract.js:**

| | trigger | portal | items |
|---|---|---|---|
| tags | `.stash-tag-count` (`initTagCountPopover`, a delegated `mouseover` on the body) | `.refract-tag-popup-portal` | one `.stash-tag-popup-chip` per tag, `href="/tags/<id>"` |
| performers | `.stash-performer-link[data-performer-name]` (`initPerformerNameTooltip`) | `.refract-performer-name-tooltip-portal` | with `refract-performer-card-hover` on the body, the performer's image above the name |

**This is why `grid/src/hosts.ts`'s `CardChipHosts` is not what the scene grid
takes.** Its `TagChip` renders Stash's own `HoverPopover` with Stash's own
`TagLink`, and a `TagLink` goes to a FILTERED SCENE LIST
(`/scenes?c=(...tags INCLUDES_ALL <id>...)`), where the theme's chip goes to
the TAG'S OWN PAGE. The ruling for this lane is that each popover shows the
same list as the DOM card's for the same scene, item for item and href for
href. Rendering the shared module's chip here would have put a different list
with different links beside a DOM card showing the theme's. On the performer
grid the same component was right for the opposite reason: that card has no
tag list of its own, so Stash's was the only one there was.

What carries over is the module's PATTERN, which is also scenegrid-fixes F6's:
give the code that already draws the thing the element it looks for, and never
own its state. `grid/src/hosts.ts` is imported read-only for `hostCapability()`
(see section 4) and nothing under `grid/src` was touched.

---

## 1. One rectangle for every count pill. `d584d82`

`grid-scenes/src/plate.ts`.

`oPillMetrics` existed because the O pill's rectangle had been written out
twice and the two copies had drifted. The tag pill now needs a rectangle too,
so the counts cluster's arithmetic moved into one exported `countPillRects`
that the bake, the O sprite, the O hit target and the tag hit target all read.
`oPillMetrics` and the new `tagPillMetrics` are two lines each on top of it,
and `bakePlate` iterates it instead of repeating the loop.

No behaviour change, and that is measurable: the whole 1440 x 1000 frame at
rest, reduced motion, old build against new, is **0 changed pixels**.

---

## 2. The canvas card carries both elements. `6c8e7d1`

`grid-scenes/src/hosts.ts` (new), `grid.ts`, `settings.ts`, `style.css`,
`tsconfig.json`.

Each card's host (the one F6 built, `refract-scenegrid-card scene-card`) gains:

```
a.refract-scenegrid-tag.stash-tag-count[href=/scenes/N]   <- over the drawn tag pill
  div.stash-tag-popup                                     <- the theme's data source
    a.stash-tag-popup-chip[href=/tags/N] x N              <- built on the first crossing
a.refract-scenegrid-perf.stash-performer-link[data-performer-name]
```

and refract.js's own delegated listeners do the rest, which means the portal,
the positioning, the styling, the 160ms grace and the travel from the badge
onto the list are refract.js's own code and not a copy of it.

### The neutralising is inline and important

These elements carry the theme's class names, which is the whole point of
them, and the price is every rule the theme aims at those classes.
`.stash-tag-count` is a painted accent pill with a border, a glow and padding;
`.stash-performer-link` carries `margin-left: -9px`, `position: relative` and a
`transform: scale(1.18) translateY(-2px)` on hover, each of which would move a
hit rect the canvas draws somewhere else. The theme's rules are `(0,2,1)` and
some of its hover rules are `!important`, so a stylesheet of ours cannot win
the argument from outside; the declarations are written inline with `important`
priority, which is `grid/src/hosts.ts`'s own lesson and its own helper. These
are our elements, so nothing another author wrote is overwritten.

The `1.18` avatar pop is deliberately among the things neutralised: the canvas
does not draw it, and a hit rect that grew while the picture did not is
exactly the class of bug scenegrid-fixes-4 closed. It is recorded as a
pre-existing picture divergence in section 6.

### The list is built on the first crossing, not at mount

This is the difference between a hover list that costs 80 nodes and one that
costs 1,156. Measured on `/performers/5/scenes`, whose 40 scenes carry about
25 tags each, all three builds through the same dev plugin:

| build | document nodes |
|---|---|
| before this lane | 1,403 |
| chips built at mount | **2,479** |
| chips built on the first crossing | **1,479** |

A thousand elements for a list nobody had opened, on the surface whose whole
reason for existing is that a DOM card's node count is the cost. `mouseover`
on the anchor is what fills it, because refract.js's listener is delegated on
`document.body` in the bubble phase and the target phase on this element always
runs first, whatever the pointer did to get there; the focus route fills it
itself before dispatching the crossing.

On `/scenes?perPage=40` the same page went 963 to **1,045** nodes: 40 anchors
plus 40 empty popups, against 3,421 for the DOM grid on the same page.

### Focus opens both, and the theme's own lists do not

`initTagCountPopover` and `initPerformerNameTooltip` listen for `mouseover` and
`mouseout` on the body and nothing else, so on the theme's own card both lists
are unreachable without a pointer. Their state is private to refract.js, so the
only way in from outside is the event they already listen for: a `mouseover`
with no `relatedTarget`, dispatched on the element and allowed to bubble, reads
to those handlers exactly as an arrival from outside does. That is the same
crossing `grid/src/hosts.ts` dispatches to open Stash's `HoverPopover` from a
keyboard.

`PROBE_KEYBOARD=1` so Chrome has seen a keyboard event, then scripted steps:

| step | result |
|---|---|
| `focus()` on the tag badge | `refract-scenegrid-tag stash-tag-count` |
| `.refract-tag-popup-portal--show` 900ms later | **yes, 10 chips, hrefs `/tags/23 161 162 6 85 341 150 10 5 2678`** |
| `blur()` | |
| the portal 900ms later | **not shown** |
| `focus()` on a performer circle | `refract-scenegrid-perf stash-performer-link` |
| `.refract-performer-name-tooltip-portal--show` 900ms later | **yes, "Kaitlyn Katsaros"** |
| `blur()`, 900ms later | **not shown** |
| the badge's focus ring | `2px solid rgb(192, 132, 252)` |
| its accessible name and role | `link`, "Tags of 9 Girl Scat Orgy_SCAT, 10." |

The ring is the accent, the house ring, not the browser default. The DOM
badge's accessible name is its visible text, the bare count; there is no text
here to read, so the name says what the count is of, the way the O pill's and
the checkbox's already do.

---

## 3. Each list against the DOM card's, item for item and href for href

`/scenes?perPage=40` at 1440, dark, scene 202, a real pointer. The card is
hovered and settled BEFORE the pointer moves to the trigger, so neither
reading is taken while the DOM card's own hover transition is still in flight
(see the note below).

### The tag list

| | the theme's DOM card | the canvas card |
|---|---|---|
| trigger class | `stash-tag-count` | `refract-scenegrid-tag stash-tag-count` |
| trigger href | `/scenes/202` | **`/scenes/202`** |
| trigger box, hovered | 193.05, 260.66, 37.81 x 16.46 | **193.00, 260.64, 37.31 x 16.33** |
| portal class | `refract-tag-popup-portal refract-tag-popup-portal--show` | **identical** |
| portalled to | `BODY` | **`BODY`** |
| box | 8, 174.56, 280 x 79.5 | **8, 174.64, 280 x 79.5** |
| background | `rgba(12, 12, 14, 0.96)` | **identical** |
| border | `1px solid rgba(255, 255, 255, 0.12)` | **identical** |
| radius / padding | 8px / 7px 7.7px | **identical** |
| items | 10 | **10** |
| **item for item, href for href, box for box** | **identical, all 10** | |

The ten, in the record's own order, which is the server's own order
(`findScene(202) { tags { id name } }` returns them in exactly this sequence):
Blowjob `/tags/23`, Dildo `/tags/161`, Fingering `/tags/162`, Gaping
`/tags/6`, Kissing `/tags/85`, Kneeling `/tags/341`, Orgy `/tags/150`, Pussy
Licking `/tags/10`, Scat `/tags/5`, SHARE `/tags/2678`. Each chip's own box
is identical to the DOM's to the hundredth (51.78, 38.92, 58.86, 48.11, 47.78,
54.86, 37.25, 78.20, 34.69, 46.92, all 18.50 tall) at `font-size: 10.08px`.

`shots/tag-popover.png` is the DOM card's list above the canvas card's.

### The performer read-out

| | the theme's DOM card | the canvas card |
|---|---|---|
| trigger class | `stash-performer-link` | `refract-scenegrid-perf stash-performer-link` |
| `data-performer-name` | `Kaitlyn Katsaros` | **`Kaitlyn Katsaros`** |
| `title` | none | **none** (removed, see below) |
| href | `/performers/308` | **`/performers/308`** |
| portal class | `refract-performer-name-tooltip-portal refract-performer-name-tooltip-portal--card refract-performer-name-tooltip-portal--show` | **identical** |
| box | 8, 32.56, 140 x 211.19 | **8, 33.45, 140 x 211.19** |
| background / radius | `rgba(255, 255, 255, 0.1)` / 16px | **identical** |
| image | `/performer/308/image` | **`/performer/308/image`** |
| name | `Kaitlyn Katsaros` | **`Kaitlyn Katsaros`** |

`shots/performer-popover.png`.

**The `title` had to go.** The canvas circle used to carry `title = name`, and
the DOM circle carries none: its hover read-out is the portal. Left on, the
canvas card would have shown two read-outs, the theme's card and the browser's
own tooltip, one under the other. The accessible name is on `aria-label` on
both.

**The O pill gained one**, for the same reason in reverse: the DOM's
`.stash-o-count` carries `title = n + " O"` and shows the browser's read-out on
hover, and the canvas pill said nothing to the same pointer. It is updated when
the count changes, and the accessible name stays on `aria-label`.

### Where the 0.08px and the 0.89px come from

Both portals are positioned once, from the trigger's `getBoundingClientRect()`
at the moment of the crossing. The DOM card's hover transform has a CSS
transition and the canvas host's is instant (scenegrid-fixes-4 made it so, to
keep the targets and the picture together), so a reading taken on a card that
was NOT already hovered catches the DOM's badge before it has moved:

| | tag list, DOM | tag list, canvas |
|---|---|---|
| straight from the gutter to the badge | 173.36 | 174.64 |
| card hovered and settled first | **174.56** | **174.64** |

0.08px once the DOM card has finished moving. The performer read-out's 0.89px
does not close, and it is the avatar's own `scale(1.18) translateY(-2px)`:
the DOM link's transition is still at t=0 when the tooltip is placed, so it
anchors to the resting circle at y 249.56 while the canvas anchors to the
hovered one at 250.45. The canvas circle does not take the 1.18 at all, in the
picture or in the target; see section 6.

---

## 4. What is imported from `grid/src/hosts.ts`, and what is not

`hostCapability()`, read-only, through the same `pixi.js` alias the tilt
import needs, plus a `react` entry added to the same `paths` block: module
resolution walks up from the IMPORTING file, so a bare `react` from
`grid/src/pluginApi.ts` finds `grid/node_modules` (absent) and never looks in
`grid-scenes/node_modules`. Eight `tsc` errors, one line of tsconfig.

It is in the grid's diagnostics so a run can record, off a live registry
rather than an assumption, that Stash's own pieces ARE available here and are
deliberately not the ones used:

```
stashPieces { HoverPopover: true, TagLink: true, PopoverCountButton: false,
              OverlayTrigger: true, createPortal: true }
hoverLists  { tags: true, performers: true }
```

`hoverLists` is the analogue that actually matters on this surface: the two
flags refract.js sets when it binds its delegated listeners.

Everything else in the module is tree-shaken out of the bundle. Checked on the
built file: `refract-grid-card-host`, `stash-perf-country`,
`refract-grid-chip-face` and `hon-battle-rank-badge` appear **0** times, so
`CardHost`, `CardHostLayer`, `CardChipHosts`, `TagChip` and `CountChip` are not
shipped. The bundle went 549.97 kB to 554.01 kB, which is this lane's own code.

**On folding the two hosts into one, which the grid-hosts ledger asks for.**
The contract does not allow it from here. `grid/src/hosts.ts`'s `CardHost`
CREATES its element with `className = 'refract-grid-card-host performer-card'`
and builds a performer card's anatomy inside it: `.thumbnail-section`,
`.rating-banner`, `.card-section`, `.stash-perf-country`,
`.stash-perf-country-name`, with `CardHostSpec` carrying `ratingBanner` and
`badgeRow`. The scene grid's host is not a second host to be replaced by it:
it is the element the hit rects live in, it carries `scene-card`, and it is
already one host per card. Making them one means parameterising `CardHost` by
anatomy, which is a change to `grid/src`, which this lane may not make. So the
scene grid keeps its own host, which now carries BOTH doors - the third
party's element and the theme's two hover lists - and the ledger row is for
the overseer, restated in section 7.

---

## 5. The proofs that had to keep passing

All on the final build unless a column says otherwise.

### The drawn card does not move

Whole 1440 x 1000 frame, reduced motion so the tier animation holds still,
old build against new:

| | changed pixels | mean abs channel difference |
|---|---|---|
| at rest, pointer off every card | **0** | 0.0000 |
| pointer parked on card 0 | **0** | 0.0000 |

And with the list OPEN, against the same card hovered without it, masking the
list's own box grown by its 24px drop shadow:

| mask | changed pixels |
|---|---|
| the list's box exactly | 19,500 |
| grown 20px | 5,606 |
| grown 30px | 1,790 (all at y 284 to 291) |
| **grown 40px** | **0** |

Not one pixel of the drawn card outside the list and its own shadow changes
when the list opens.

### The hover union, and the preview

The ruling: the pointer over an open popover keeps the card hovered, and the
preview keeps playing. **Measured first on the theme's own DOM card**, pointer
moved from the badge onto the open list: `.scene-card:hover` goes from **1 to
0**. The DOM card DROPS its hover there, because refract.js's portal is
`position: fixed` on the body with `pointer-events: auto` while shown, and
directly over the card it belongs to. So the DOM card visibly un-scales while
the list it opened is still up. **The canvas holds instead**, which is the
theme's own stated intent one rule along (`08_misc_mid.css`:
`.scene-card:has(.stash-performer-popup:hover)`, written for the inline popup
this theme now hides), and it is what the two rulings ask for.

`pointerleave`'s `relatedTarget` is read synchronously rather than waiting for
the portal's own `pointerenter`: the boundary events for one move are
dispatched old-chain-first, so a hold decided on the portal's enter arrives one
event too late and the card blinks out and back. The release is a
`pointermove` on the window, bound only while a hold is live, because the list
can also go away without a `pointerleave` (refract.js dismisses it on scroll).

Card 0, real pointer, the renderer's own state and the preview's own:

| pointer on | hovered cards | hold | list | preview index | attached | drawn | paused | frame luminance |
|---|---|---|---|---|---|---|---|---|
| the card body | `[0]` | no | - | 0 | true | true | **false** | 120.93 |
| the tag pill | `[0]` | no | **open** | 0 | true | true | **false** | 90.76 |
| **the open list** | **`[0]`** | **held** | **open** | **0** | true | true | **false** | 115.25 |
| still on the list, 800ms later | `[0]` | held | open | 0 | true | true | **false** | 115.27 |
| back on the card | `[0]` | released | closed | 0 | true | true | **false** | 115.93 |
| the gutter | `[]` for card 0 | no | closed | - | | | | |

The preview never pauses and its index never leaves card 0, so it is not
cleared and restarted at any step; the frame luminance moves between samples,
so it is a moving picture and not a frozen one.

### Advanced Rating still injects, and its click is still swallowed

`/scenes?perPage=40` at 1440, a real press and release on the button:

| | old | new |
|---|---|---|
| `.adv-favourite-card-btn` on the canvas grid | 40 of 40 live cards | **40 of 40** |
| its box on card 0, card hovered | | 260.29, 150.16, 29.12 x 29.12 |
| its `title` | | `Mark as favourite` |
| the operation the click sent | `mutation SceneUpdate` | **`mutation SceneUpdate`** |
| the guard swallowed it | yes | **yes** |
| the location after the click | `/scenes?sortby=date&sortdir=asc` | **unchanged** |
| scene 202 on the server afterwards | | `o_counter 9, rating100 90, organized false`, no Favourite tag |

The click reaches the plugin and does not reach the card link, on both builds.
One uncaught error follows that click on BOTH builds,
`data.data.findScene.performers is not iterable` out of
`stashUserscriptLibrary`: it is a third party reading the write guard's stubbed
`SceneUpdate` response, it is identical before and after, and no run in this
log without a click has a single error.

### The tilt still holds

`__refractSceneGridTilt()` on both builds, same pointer positions, same page:

| pointer | | old | new |
|---|---|---|---|
| (60, 180) | corners | 9.208101, 143.094030 / 294.416824, 144.002257 / 292.731175, 307.621932 / 10.979889, 310.827874 | **identical, all 8 figures** |
| | glare opacity / angle | 0.03449279 / -129.893556 | **identical** |
| (250, 275) | corners | 14.545418, 146.213639 / 296.228368, 142.904431 / 298.037820, 310.678127 / 12.826054, 309.772431 | **identical, all 8** |
| | glare opacity / angle | 0.14675994 / 50.242345 | **identical** |
| glare square side | | 542.4 | 542.4 |

### The ten-hover proof, and the 404 proof

`/scenes?sortby=random_11&sortdir=asc`, eleven consecutive hovers with a real
move to the gutter between each. Card 3 is scene 196103 and card 10 is scene
198395; both answer 404 for `paths.preview`.

| card | scene | old: drawn / attached / badSources | new: drawn / attached / badSources |
|---|---|---|---|
| 0-2 | 175378, 39949, 69296 | true / true / 0 | **true / true / 0** |
| **3** | **196103** | **false / false / 1** | **false / false / 1** |
| 4-9 | 30047, 48460, 97227, 183339, 15433, 116321 | true / true / 1 | **true / true / 1** |
| **10** | **198395** | **false / false / 2** | **false / false / 2** |

The tilt was active on all eleven on both builds, and both runs had zero
uncaught errors. In pixels, three clipped samples 420ms apart against each
card's own resting cover, on the new build:

| card | scene | rest | the three samples | MAD from its own rest cover | largest consecutive MAD |
|---|---|---|---|---|---|
| 0 | 175378 | 155.7 | 93.2 96.1 96.3 | 90.30 | 60.88 |
| 1 | 39949 | 156.0 | 157.8 146.6 150.7 | 31.17 | 28.26 |
| 2 | 69296 | 112.9 | 119.3 116.8 110.5 | 36.69 | 37.20 |
| **3** | **196103** | 110.1 | 110.1 110.1 110.1 | 12.04 | **0.00** |
| 4 | 30047 | 126.5 | 125.4 154.4 126.5 | 74.06 | 84.26 |
| 5 | 48460 | 114.5 | 101.5 99.7 100.0 | 52.67 | 53.37 |
| 6 | 97227 | 74.5 | 77.7 75.4 72.7 | 20.39 | 20.17 |
| 7 | 183339 | 72.9 | 89.8 72.0 72.3 | 49.43 | 48.03 |
| 8 | 15433 | 67.1 | 69.3 74.3 73.6 | 25.45 | 20.13 |
| 9 | 116321 | 69.9 | 72.2 71.4 72.4 | 11.92 | 8.58 |
| **10** | **198395** | 96.7 | 101.4 101.4 101.4 | 6.87 | **0.00** |

Nine of eleven draw a moving picture; the two refused hold their cover
byte-identically across their three samples.

### The black lead-in proof

The cover interior sampled every 60ms over the first 1.6 seconds of a hover,
on four cards, against each card's own settled hovered cover. Run on both
builds through the same instrument, so the difference between the columns is
this lane's contribution:

| card | build | hovered cover | lowest of 26 | against it | as a share of it |
|---|---|---|---|---|---|
| 0 | before | 104.5 | 78.6 | -25.9 | 75% |
| 0 | **after** | 104.4 | 78.6 | -25.8 | **75%** |
| 1 | before | 138.9 | 136.9 | -2.0 | 99% |
| 1 | **after** | 138.9 | 136.9 | -2.0 | **99%** |
| 2 | before | 72.0 | 73.0 | +1.0 | 101% |
| 2 | **after** | 72.6 | 73.0 | +0.5 | **101%** |
| 3 | before | 96.7 | 84.1 | -12.6 | 87% |
| 3 | **after** | 96.7 | 84.1 | -12.6 | **87%** |

Identical to a tenth of a grey level on every card. A black lead-in frame
reads 0 to 0.5 on this library; the lowest of 104 samples reads 73.0.
`offset` was 0.8 and `drawn`, `loaded` and `attached` true on all four.

### Tab cycles with all three grid switches on

Two full cycles per page, real selector-resolved clicks on each visible tab,
with `refract.webglPerformerGrid` and `refract.webglEntityGrids` seeded on
beside this lane's scene grid.

| page | tab | route | scene-grid hits | which canvas | canvases | nodes before | nodes after | cycle 2 | errors |
|---|---|---|---|---|---|---|---|---|---|
| performer 5 | Scenes | `/performers/5/scenes` | **40** | scene grid | 1 | 1403 | **1479** | identical | 0 |
| | Galleries | `/performers/5/galleries` | 0 | entity grid | 1 | 944 | 944 | identical | 0 |
| | Images | `/performers/5/images` | 0 | entity grid | 1 | 1088 | 1088 | identical | 0 |
| | Groups | `/performers/5/groups` | 0 | none | 0 | 888 | 888 | identical | 0 |
| | Appears With | `/performers/5/appearswith` | 0 | performer grid | 1 | 1544 | 1544 | identical | 0 |
| studio 505 | Scenes | `/studios/505/scenes` | **4** | scene grid | 1 | | 742 | identical | 0 |
| | Performers | `/studios/505/performers` | 0 | performer grid | 1 | | 722 | identical | 0 |

Exactly one canvas on every tab and never two, and the second cycle lands on
the first's numbers everywhere. The studio's Galleries, Images and Groups tabs
are present at zero size and clicking them does nothing, which is what
scenegrid-fixes-4 recorded; their rows repeat the Scenes route.

### Frame cost

3-second `requestAnimationFrame` samples on `/scenes?perPage=250` at 1440,
both builds through the same dev plugin. Headless Chrome runs the loop
uncapped, so the interval is the whole main-thread cycle.

| condition | build | fps | mean interval | p95 | longtask | tilt renders | tilt ms |
|---|---|---|---|---|---|---|---|
| **at rest, pointer off every card** | before | 359.13 | **2.783** | 2.900 | 0 | 0 | 0 |
| | **after** | 359.63 | **2.780** | 2.900 | 0 | **0** | **0** |
| pointer parked on a card | before | 359.83 | 2.778 | 3.600 | 0 | 1081 | 42.8 |
| | after | 359.49 | 2.780 | 3.700 | 0 | 1080 | 47.2 |
| **pointer on an OPEN list** | after | 359.55 | **2.780** | 3.600 | 0 | 1080 | 38.3 |

**The frame cost at rest is unchanged**: 2.783 against 2.780ms, and the tilt's
own counters do not move at all before the first hover. With a list open the
frame cost is a parked hover's, because the card is held hovered and nothing
else is running.

Style recalculation, the probe CLAUDE.md's open issue specifies (a custom
property on `documentElement` and a `body.offsetHeight` read, thirty times),
median of four passes on `/scenes?perPage=250` at 1440:

| build | document nodes | 30 passes |
|---|---|---|
| canvas, before this lane | 1,016 | 257.45 ms |
| **canvas, after** | **1,106** | **240.30 ms** |
| the DOM grid | 18,339 | 1,734 to 1,739 ms |

The 90 extra nodes (45 anchors, 45 empty popups) cost nothing measurable, and
the canvas stays about 7.2x cheaper than the DOM grid on the measurement this
rebuild exists for.

### Widths, modes and targets

`/scenes?perPage=40`, the final build:

| width | mode | live cards | tag hosts | targets | nodes | horizontal overflow | errors |
|---|---|---|---|---|---|---|---|
| 1440 | dark | 40 | **40** | 203 | 1,046 | none | 0 |
| 1440 | light | falls back to the DOM grid | | | 3,424 | none | 0 |
| 968 | dark | 24 | **24** | 122 | 853 | none | 0 |
| 807 | dark | 30 | **30** | 152 | 925 | none | 0 |
| 600 | dark | 18 | **18** | 92 | 781 | none | 0 |
| 390 | dark | 26 | **26** | 132 | 877 | none | 0 |
| 390 | light | falls back | | | 3,424 | none | 0 |
| resize sweep 390 to 1600 | dark | 40 | 40 | 203 | 1,105 | none | 0 |
| lite | dark | 40 | 40 | 203 | 1,105 | none | 0 |
| reduced motion | dark | 40 | 40 | 203 | 1,105 | none | 0 |

Every card that draws a tag pill carries a tag host, at every width. Light
hands the page to Stash as it did, and the console still says so
(`falling back to the DOM grid: light mode`).

**The hit test** (each target hit-tested at its own centre, "self" meaning
nothing covers it), `/scenes?perPage=40`:

| | before | after |
|---|---|---|
| 1440 | 101 of 102 | **125 of 127** |
| after a 390-to-1600 resize sweep | | **117 of 117** |
| 390 | 50 of 58 | **53 of 72** |

At 1440 the misses are two targets under the floating pager at the bottom of
the viewport, which is the class of miss scenegrid-fixes-4 and scenegrid-tilt
both recorded; the second is the new tag badge at the same place.

**At 390 the 19 misses are 11 of one kind and 8 of another, and both are
parity.** Eight are targets under the mobile dock, which the before build has
too. The other 11 are the card's own hit anchor whose CENTRE is covered by the
tag badge, and the cause is the theme's own hover bridge:
`08_misc_mid.css` gives `.stash-tag-count::after` a `left: -8px; right: -8px;
bottom: 100%; height: 14px; pointer-events: auto` strip so the pointer can
travel from the badge into the list without crossing a dead zone. At 390 the
card is 171 x 102 and that strip reaches the card's centre point.
**The theme's own DOM card does exactly the same thing at the same width**:
`document.elementFromPoint` at the card's centre returns `.stash-tag-count` on
**8 of the 12** DOM cards measured, with the DOM and canvas card boxes
identical (20.4, 106.1, 171.1 x 102.1 on both). The canvas is at parity, not
behind, and the bridge is kept for that reason.

---

## 6. What is still divergent, and is not this lane's

**The avatar's hover pop.** The theme's `.stash-performer-link:hover` scales
the circle `1.18` and lifts it 2px; the canvas neither draws it nor moves the
target, before this lane or after. Measured with the card hovered and settled,
the same circle on the same scene: the DOM's is 17.00, 245.31, 32.92 x 32.48
and the canvas's 21.30, 250.45, 27.04 x 27.04, the canvas's being the resting
26px circle under the card's own 1.04. It is the 0.89px the performer read-out
opens lower by. Neutralising the rule was NOT optional once the class was on
the anchor: a hit rect that grew while the picture did not is the bug
scenegrid-fixes-4 exists to have closed. Drawing the pop is a plate and
renderer change and belongs to whoever takes the circles next; the class is
now on the anchor, so the two halves can be paired in one place.

**A floating tier's per-frame bob** is still not followed by the hit layer or
by these hosts, so on a Legendary or Perfect card the tag badge and the
circles sit at the card's resting row while the drawn card bobs around them.
That is the ledger row grid-fixes-5 opened, now with two more riders. Under
reduced motion the tiers do not float at all.

---

## 7. The console line, and the clause this lane may not edit

`knownGaps()` returns an **empty list**, and the console prints **no**
`not drawn:` line at all. Read back on a live mount, the whole of what the
grid logs:

```
[refract-scenegrid] registered on SceneCardGrid
[refract-scenegrid] drawing the WebGL grid
```

against the before build's third line,
`[refract-scenegrid] not drawn: the hover lists behind a card's counts (the
count pills are drawn, the popover they open is not)`.

**For the overseer.** `refract.js` belongs to the overseer's deploy and this
lane touched no line of it. The Scene list row's help text at **line 3439**
still names two gaps, and both are closed. The clause to remove is

> Two things are not drawn yet: the card's 3D tilt under the pointer and the
> glare that sweeps with it, and the hover lists behind a card's counts.

and there is no sentence to put in its place: the row should carry NO
not-drawn sentence at all. The whole help text becomes

> Draw the scene list in one piece instead of a card at a time, with one hover
> preview at a time instead of a video for every card on screen. Same cards,
> same toolbar, same filters. Falls back to the list you have now on the
> Classic scene card and in light mode. Takes effect the next time a scene
> list loads.

The Performer row at line 3447 and the entity row at line 3455 keep their own
clauses; they are the grid-tilt, grid-back and entity-grid lanes' to retire.

**Two more for the overseer.**

1. **One host per card is now true on this surface and the shared module is
   still two.** `grid/src/hosts.ts`'s `CardHost` cannot serve a scene card
   without being parameterised by anatomy, which is a `grid/src` change. The
   grid-hosts ledger's item 3 stays open, with the shape of the fix named:
   `CardHostSpec` needs the host's class and its inner scaffold to be data,
   not literals.
2. **The theme's DOM scene card drops its own hover when the pointer moves
   onto the tag list it opened**, measured at 1 to 0 `.scene-card:hover`. The
   canvas card now holds it, which is the canvas ahead of the DOM card. The
   DOM card could take the same treatment: it already has the rule for the
   inline popup this theme hides, and the portal is what the rule needs to
   name. A ruling, not a fix this lane can make.

---

## Closing checks

- **No writes escaped.** After the last run the server's
  `{ configuration { ui } }` holds 10 top-level keys and one `refract` object
  with 52 keys, and **no `webgl*` key and no `own*` key** at either level. The
  only bodies the guard swallowed in any run were stash-tv's own
  `ConfigurePlugin`, one per load, and the one `SceneUpdate` the Advanced
  Rating click sent in the section-5 proof.
- **No entity was written.** Scene 202 reads `o_counter: 9`, `rating100: 90`,
  `organized: false` and the same ten tags it read before the lane started; no
  Favourite tag was added by the swallowed click.
- `node --check refract.js` and `bash tools/lint/run.sh refract.js` exit 0
  before every commit; `tsc --noEmit` clean in `grid-scenes`; the Vite build
  clean; `grid-scenes/dist` committed with its source.
- **The dev plugin has been removed.** See the final message.

## The commits

| commit | what |
|---|---|
| `d584d82` | one rectangle for every count pill: `countPillRects`, `tagPillMetrics`, `bakePlate` reading them |
| `6c8e7d1` | the canvas scene card opens the theme's two hover lists; the hold that keeps the card hovered under an open list; the O pill's `title`; `knownGaps` empty |

---

## 8. The merge, and a lane that reached the same answer

`entity-pages` moved on while this lane ran (grid-back, front-adopt,
entitygrids-tilt, grid-tilt-2), and one of those commits changed
`grid/src/tilt.ts`, which this bundle imports, so its `dist` was rebuilt on
both sides. Merged in, `grid-scenes/dist` rebuilt from the merged source
(554.40 kB) and re-verified through the same dev plugin:

| | merged build |
|---|---|
| live cards / tag hosts | 40 / **40** |
| targets / hit test | 203 / 125 of 127 |
| document nodes | 1,044 |
| the console's third line | none: `registered on SceneCardGrid`, `drawing the WebGL grid` |
| tag list, item for item and href for href against the DOM's | **identical, all 10** |
| tag portal box | 8, 174.64, 280 x 79.5 against the DOM's 8, 174.56, 280 x 79.5 |
| performer read-out | 8, 33.45, 140 x 211.19, `Kaitlyn Katsaros`, against 8, 32.56 |
| the hold, on the pill / on the list / back on the card | no / **held** / released |
| preview `paused` at every step | **false** |
| uncaught errors | 0 |

**The front-adopt lane reached the same answer independently**, and that is
worth recording because the two lanes never spoke. `pages-front/src/card-hosts.ts`
carries the same two sentences this file does: `.stash-performer-link
[data-performer-name]` and `.stash-tag-count` are what refract.js delegates on,
so a rect in a hit layer wearing those classes gets the theme's own popover,
its own styling, its own hover bridge and its own body portal rather than a
copy of any of it; the paint is neutralised inline with `important`; and focus
is turned into a `mouseover` with no `relatedTarget`. Two surfaces, two
lanes, one pattern.

Two small divergences between the two, for the overseer to settle rather than
for either lane to churn:

1. **The home rows build their tag chips at mount and the scene grid builds
   them on the first crossing.** The measurement is in section 2: a thousand
   nodes on a heavily tagged page. A home row shows fewer cards at once so it
   costs less there, but the lazy fill is three lines and is the better half.
2. **The accessible name on the tag badge.** The home rows use "10 tags"; the
   scene grid uses "Tags of `<scene title>`, 10.", because on this card the
   checkbox and the O pill already name the scene ("Select `<title>`", "O
   counter for `<title>`, 9. Add one.") and a bare count beside them says
   nothing about which card it belongs to. One of the two should win.
