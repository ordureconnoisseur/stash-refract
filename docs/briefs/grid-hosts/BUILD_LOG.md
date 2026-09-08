# grid-hosts build log

The two things the performer grid's canvas card could not do that the theme's
DOM card can: carry another plugin's element, and open the hover list behind a
count. Both are shared pieces. The scene grid, the entity grids and the home
rows have the same holes and take the same module.

Branch `grid-hosts`, worktree `C:\Users\ethork\Projects\stash-refract-gridhosts`,
based on `entity-pages` at 3c884e2.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard, and the only
  swallowed operation in any run was stash-tv's own `ConfigurePlugin`.
- The theme's deploy directory was never touched. Every run printed the same
  deploy fingerprint, `9adb44f2c2e2`.
- **One dev plugin, `refract-zzz-gridhosts-dev`.** Its id sorts after
  `refract` AND after `refract-zz-gridtilt-dev`, so Stash loads it first and
  its `PerformerCardGrid` registration is the one kept. Its setting key is
  rewritten to `refract.gridhostsGrid` and its diagnostics global to
  `__refractGridHosts`, for a reason the template only half states: `instead`
  functions CHAIN (`runInstead` in Stash's `patch.tsx` hands each one a `next`
  that proxies to the one after it), so a lane whose plugin sorts later still
  gets its turn as long as the earlier lane's gate says off. With this key off
  this copy delegates and the tilt lane's copy draws, which is what makes two
  grid lanes able to share one instance. Confirmed in the wild: the grid-back
  lane's `refract-zzzz-gridback-dev` appeared mid-round and sorts AFTER this
  lane's, so it loaded first for the last several runs, and every one of those
  runs still reported this lane's own mount, badge and popover numbers, because
  its gate said off and it handed over. Both dev plugins were removed at the
  end of their lanes; only the back lane's remained when this one finished.
- `swap.sh old|new` puts either build in that dev plugin, key-rewritten the
  same way, so before and after are measured through the same door and a
  "before" run is not a run with no plugin. `old` is `grid/dist` exactly as
  committed at 3c884e2.
- Probe port 9240, `PROBE_LANE=grid-hosts`, a private copy of `probe.js` and
  `stamped.sh` with the port changed and nothing else. Every run carried, in
  order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js` and
  exactly one locked seed (`pre-hosts-on.js` / `pre-hosts-off.js`, this lane's
  own copies of `pre-grid-on` / `-off` written against its own key; the "off"
  one pins the theme's key off as well, so a DOM run is a DOM run).
- Two more prescripts, both measurement-only and neither shipped:
  `pre-pills.js` pins `refract.pcPills` so the tag, image, gallery and group
  slots are drawn (the user's own list is four pills and does not include
  tags), and `pre-unhide-popovers.js` strips the theme's
  `display: none` from Stash's own `.card-popovers` row on the DOM card, both
  from the rule in `03_cards.css` and from the inline style
  `initPerformerCards` writes, so the DOM card's own chips can be hovered with
  a real pointer and compared. It also takes the theme's pill strip out of the
  hit test, because the strip is painted over the row that has just been
  un-hidden and a real pointer aimed at Stash's tag chip lands on the strip.
- Pixel comparisons are taken under
  `PROBE_MEDIA="prefers-reduced-motion:reduce"`, because two frames of a
  floating tiered card are not the same picture.
- **No writes escaped.** See the closing section.

---

## 0. What the theme's DOM performer card actually shows, measured

The brief's first job was to read the DOM card rather than assume it, and the
answer changed the shape of the work.

**The theme HIDES Stash's own popover row entirely.** `03_cards.css` carries
`body.stash-liquid-glass .performer-card > .card-popovers { display: none
!important }` and `initPerformerCards` writes the same thing inline. So on the
theme's card as shipped:

| chip | Stash's own card | the theme's card | the canvas, before |
|---|---|---|---|
| scenes | tooltip + link | a pill, a link | a pill, a link |
| images / galleries / groups | tooltip + link | a pill, a link, only in a slot | a pill, a link |
| tags | **a hover list** | a pill, a plain readout, no list | a pill, no target at all |
| o count | an inert button | a pill, no target | a pill, no target |

`refract.js` says so in its own words beside `FRONT_STATS`: "The tag count is a
hover popover rather than a link in Stash, so its pill is a plain readout: the
popover is on the card's own tag affordances and cannot be forwarded from a
chip without owning its state (P4)."

So "the hover lists behind a card's counts", the clause the Performer list
switch names, is a gap against STASH's card, not against the theme's, and the
only genuine list in it on v0.31.1 is the tag count's. Read off
`PerformerCard.tsx` at the released tag: `PopoverCountButton` is an
`OverlayTrigger` with a `Tooltip`, not a popover, on all four counts; only the
tag chip is a `HoverPopover`, with `performer.tags.map(tag => <TagLink
linkType="performer" tag={tag} />)` as its content.

**Which of Stash's pieces are actually in the registry**, read live off
`PluginApi.components` (113 entries) rather than from the source:

| piece | registered | why |
|---|---|---|
| `HoverPopover` | **yes** | `PatchComponent("HoverPopover", ...)` |
| `TagLink` | **yes** | `PatchComponent("TagLink", ...)` |
| `PerformerCard.Popovers` | **yes** | it is a patch point |
| `PopoverCountButton` | **NO** | it is not a `PatchComponent` |
| `CountButton`, `OCounterButton`, `Count` | **NO** | same |
| `FavoriteIcon`, `RatingBanner`, `CountryFlag` | **NO** | same |

`PluginApi.libraries.Bootstrap` and `.Intl` are published, so the tooltip
`PopoverCountButton` shows can be built from Stash's own `OverlayTrigger`,
`Tooltip` and `useIntl` with the string `getTitle()` builds, which is the
ruling's own fallback for a piece that is not in the registry.

**Why not render `PerformerCard.Popovers` whole**, since it IS registered: it
returns one `<hr>` plus one `ButtonGroup` whose six children are in a fixed
order, and the canvas needs each chip over its own drawn pill in the user's
slot order. Splitting that row means positioning another component's children
from outside, which is the same work with less control, no accessible name on
any chip (the count alone is the whole name), and an `.hon-`style dependency
on the row's internal shape: the tag chip's wrapper carries no class at all.
The pieces below are Stash's own; only the arrangement is ours.

---

## 1. One DOM host per card. `2a73761`

`grid/src/hosts.ts` (new), `grid.ts`, `component.ts`, `index.ts`,
`pluginApi.ts`, `settings.ts`, `style.css`.

### Why a host and not a drawing

Ascension's rank is not on the card's record. `ascension.js` builds it in
`calculateAllPerformerRanks`: every performer whose `rating100 > 1` or whose
`custom_fields.hotornot_stats` shows a match is scored by
`calculateBattleScore`, the whole set is sorted, and the rank is the position
in that sort. `custom_fields.hotornot_stats` on a performer holds
`total_matches`, `wins`, `losses`, `current_streak`, `best_streak`,
`worst_streak` and nothing else: no rank, no score. So drawing the badge from
`performer.custom_fields` would mean re-implementing another plugin's ranking
over the whole library, which is 6.20 rule 1 and P4 at once.

`custom_fields` IS on Stash's `PerformerData` fragment, so the grid already has
it and no query needed extending. It is simply not enough.

### What the host is

One transparent div per visible card, in its own layer between the canvas and
the hit layer, carrying the DOM performer card's class anatomy:

```
div.refract-grid-card-host.performer-card   [data-stash-pc][data-refract-flip]
  div.thumbnail-section                      <- Ascension's own selector
    a.refract-grid-host-id[href=/performers/N]  <- where it reads the id
    div.rating-banner                        <- what it replaces
  div.card-section                           <- refract.js's parking target
    span.stash-perf-country
      span.stash-perf-country-name           <- the slack, so the badge is right
```

`replaceAllRatingBannersWithBadges` collects `.thumbnail-section:not(.processed)`
and its MutationObserver watches the whole body for added nodes carrying that
class, so a host appended mid-scroll is picked up exactly as a card Stash
rendered would be. `processPerformerCard` then reads the id off the anchor and
`ratingBanner.replaceWith(badge)`.

`refract.js`'s own `integrateAscensionBadges` then finds
`.performer-card .hon-battle-rank-badge`, dresses the badge (its flame glyph,
the stripped "Rank #", the Ascended score lifted into `.refract-ascension-score`)
and parks it. The host makes both of its parking paths land in the same box:
`.card-section` IS the badge's row and `.stash-perf-country` fills it, so
whether the country path or the `refract-chin-with-rank` fallback runs does not
matter and the host does not have to know whether the user has hidden the
country caption.

Three of refract.js's own idempotence flags keep it off the host:
`data-stash-pc` (`initPerformerCards`), `data-refract-flip`
(`injectPerformerCardFlip`) and `_stashTilt` (`cardTiltBind`). Nothing in
refract.js was changed.

### The neutralising is inline and important, and that was measured

The host is called a performer card, so every chin rule the theme and Stash own
lands on it. A stylesheet cannot reliably win that from outside. Measured on
the live page with a CSSOM walk: a `(0,4,1)` rule of ours lost to the theme's
chin padding, and the reason a specificity count made from the source cannot
see is that the winning declaration is inside an `@media` block, which has no
`selectorText` and is invisible to a naive rule walk. The chin came out with
`padding: 8.4px 7.7px` against our `padding: 0 !important`, and the read-out
sat 25.07px in from the card's right edge instead of 8.69.

`hosts.ts` now writes its neutralising declarations inline with `important`
priority, which is the one thing in the cascade a stylesheet cannot outrank,
and they are our elements so nothing another author wrote is overwritten.
`transform` is deliberately left out of that set, because the hit layer writes
it on the host to walk the card's hover scale and a plain assignment there
would silently drop the priority.

Two rules stay in the stylesheet: the layer itself, and
`pointer-events: none` on the badge, which has to be won on someone ELSE's
element. The theme sets `pointer-events: auto !important` at three classes, so
that rule is four classes plus a type. It matters because on the DOM card the
badge sits INSIDE the country link, so a click on it filters by country; here
the country link is the transparent anchor directly underneath, and a badge
that swallowed the click would take the country filter away from the one part
of the row a pointer naturally lands on.

### The badge's row is the caption's LINE, not the caption's target

The plate reports the country as a hit box `rem(COUNTRY_SIZE) * 1.3` tall,
which is what a finger aims at; `a.stash-perf-country` on the DOM card is one
`--fs-sm`, 11.2px on this instance, and the badge fills it. Given the taller
box and `align-items: center` the read-out landed 0.95px low on every card.

And the token has to be RESOLVED, not parsed:
`getComputedStyle(body).getPropertyValue('--fs-sm')` hands back `0.8rem`, and
the root size on this instance is 14, not 16. Read as `0.8 * 16` the row came
out 12.8 against the badge's real 11.2 and the read-out sat 0.8px low. A
never-painted probe span with `font-size: var(--fs-sm)` is asked instead, once,
cached, and thrown away on every relayout because the root size moves with the
browser's zoom.

### Measured: the badge on the canvas card against the badge on the DOM card

`/performers?q=SweetBettyParlour` at 1600 dark, performer 1, whose tooltip on
both builds reads `Battle Rank #16 of 492 performers (Ascended Score: 10.44)
(Rating: 91/100)`:

| | canvas | the theme's DOM card |
|---|---|---|
| card box | 673.66, 167.23, 252.66 x 378 | 673.67, 167.23, 252.66 x 377.98 |
| badge box | 888.50, 479.03, 29.13 x 11.20 | 888.52, 479.02, 29.13 x 11.20 |
| badge x from the card's left | **214.84** | 214.85 |
| badge y from the card's top | **311.80** | 311.79 |
| badge right edge from the card's right | **8.69** | 8.68 |
| rank text | **16** | 16 |
| Ascended score | **10.44**, `display: none` | 10.44, `display: none` |
| badge parent | `stash-perf-country refract-country-with-rank` | the same |
| computed font-size / weight | 11.2px / 700 | 11.2px / 700 |
| computed filter | `drop-shadow(rgba(0,0,0,0.62) 0 1px 1px)` | the same |
| `pointer-events` | **none** (the link below keeps the tap) | auto |

Every axis within 0.02px. The score is present and hidden in both, because the
user has `refract-pc-hide-score` on and the theme's own gate is what hides it:
the canvas card obeys the customiser because the badge inside it is the theme's
own element under the theme's own rules.

### Measured: nothing the canvas draws moved

The same route and width, reduced motion, 26-second settle in both halves so
Ascension has built its rank cache, `old` (3c884e2's `grid/dist`) against
`new`, both through the same dev plugin:

| | old | new |
|---|---|---|
| changed pixels, whole 1600 x 1000 frame | | **510** |
| their x range | | 883 to 915 |
| their y range | | 492 to 514 |
| changed pixels outside the badge's own box grown by its ember halo | | **4** |
| document nodes | 520 | **553** |
| uncaught errors | 0 | **0** |

The badge's box in that frame is 888.5, 496.08, 29.13 x 11.20; the four
stragglers are at y 514, 6.7px under its bottom edge, which is its own
`drop-shadow(0 1px 1px)` plus the flame's `drop-shadow(0 0 3.5px)` ember. So
the only pixels this lane changed are the read-out and its own shadow. Not one
drawn pixel of the card, the strip, the name band, the tier sash or the
thumbnail moved. `shots/badge-before-after.png` is the crop at 3x, before beside
after.

---

## 2. Stash's own hover pieces, over the drawn pills. Same commit

Rendered through `PluginApi.ReactDOM.createPortal` into the chip's own hit
element, so they stay under Stash's configuration, intl and router providers
(all above this fiber and nowhere else) while living in the hit layer's
coordinates. The controller publishes the chip list to React only when it
CHANGES, and a virtualised grid re-mounts the same performer's same slot with
a new element, so the signature carries a per-element serial and not just the
key: without it React keeps portalling into elements that have left the
document.

### The tag chip

It had no target at all: `hrefFor` returned null for tags, so the pill was
painted and nothing was under it. It is now a `<button>` in the hit layer (not
a link: neither Stash's card nor the theme's makes it one, and a link to
nowhere is a lie a screen reader reads out) with `aria-haspopup` and the name
`Tags of <performer>`, carrying Stash's own `HoverPopover` with one Stash
`TagLink` per tag at `linkType: "performer"`.

**Measured against the DOM card's own chip, same performer, same width**, the
DOM one hovered with a real pointer after the theme's `display: none` was
stripped from its own rule:

| | canvas | the theme's DOM card |
|---|---|---|
| popover class | `fade hover-popover-content show popover bs-popover-bottom` | identical |
| items | **34** | 34 |
| **item for item and href for href** | **identical, all 34** | |
| box | 134 x 1948.77 | 134 x 1948.77 |
| background | `rgba(20, 20, 24, 0.97)` | identical |
| border radius | 12px | identical |
| portalled to | `body` | `body` |
| badge classes | `tag-item tag-link badge badge-secondary` | identical |

The hrefs are the performer-filtered ones, for example
`/performers?c=(...tags INCLUDES_ALL 166 Amateur...)&sortby=name`, which is
what `linkType: "performer"` buys and what a scene-filtered list would have got
wrong.

### Focus opens it

`HoverPopover` shows on `onMouseEnter` and has nothing else, so on Stash's own
card the tag list is unreachable without a pointer. Its `show` state is
private, so the only way in from outside is the event it already listens for.
React synthesises enter and leave from the native `mouseover` and `mouseout` by
comparing `relatedTarget`, so a `mouseover` with no related target reads as an
arrival from outside the tree and fires `onMouseEnter` exactly as a real
pointer does. The chip's focus and blur are turned into that crossing.
Patching `HoverPopover` on the plugin API was the other route and is worse: it
is one global component and the patch would reach every popover in Stash to
serve one chip.

Measured with real input, `PROBE_KEYBOARD=1` so Chrome has seen a keyboard
event, then scripted steps:

| step | result |
|---|---|
| `focus()` on the chip | `focused Tags of SweetBettyParlour` |
| `.hover-popover-content` 900ms later | **1** |
| `blur()` | |
| `.hover-popover-content` 900ms later | **0** |
| the chip's focus ring | `2px solid rgb(192,132,252)`, offset 2px |

The ring is the accent, which is the house ring from `style.css`'s own token
fallback, not the browser default.

### The four count chips

`PopoverCountButton` is not registered, so the chip keeps the hit layer's own
anchor (a real link, with a name the bare count does not carry, a tab stop and
the card's hover union) and takes Stash's own `OverlayTrigger` and `Tooltip`
as a transparent face inside it. The title is `PopoverCountButton.getTitle`'s
own arithmetic through Stash's own `useIntl`, so it is translated wherever
Stash's own is.

Measured on the Scenes chip, same performer, real pointer:

| | canvas | the theme's DOM card |
|---|---|---|
| tooltip class | `fade show tooltip bs-tooltip-bottom` | identical |
| text | **636 Scenes** | 636 Scenes |
| box | 81.83 x 38.56 | 81.83 x 38.56 |

The o-count chip is deliberately not given one. `OCounterButton` on a performer
card is handed a value and no `onIncrement`, so both of its buttons call
`undefined?.()`: it is an inert control, and 6.22 says an inert control is
worse than none. The count itself is drawn on the canvas pill, so nothing Stash
shows has gone.

### The count links now carry the extra criteria

Stash's own card calls
`makePerformerScenesUrl(performer, extraCriteria?.performer, extraCriteria?.scenes)`,
and `extraCriteria` is on the props of every card grid Stash renders inside
another entity's page. `hrefFor` called the builders with the performer alone,
so on `/tags/52/performers` the canvas card's Scenes chip dropped the tag and
went to a different list from the DOM card's chip beside it. The prop is now
passed through `index.ts` to the controller and into all four builders.

---

## 3. The switch's four gaps are now two

`knownGaps` no longer names the Ascension rank at all: the badge is drawn by
Ascension itself into the host, so where the plugin is installed it lands on
the canvas card, and where it is not there was never a rank. The hover-list
clause is now CONDITIONAL on `hostCapability()`, which asks
`PluginApi.components` for `HoverPopover` and `TagLink` and
`PluginApi.ReactDOM` for `createPortal`. That condition is answerable, which is
the difference from the `.hon-battle-rank-badge` document query it replaces:
that one asked for a DOM performer card, which is the thing this grid removes,
so it read false on every list and the line was never printed.

**This leaves refract.js's Performer list switch ahead of the code**, and this
lane may not edit that file. Its help still says four things are not drawn:
"the card's 3D tilt under the pointer and the glare that sweeps with it, the
back of the card, the Ascension rank, and the hover lists behind a card's
counts". **Two of those clauses are now false** and should be struck by whoever
owns `refract.js` once the tilt and back lanes close the other two. Recorded
here rather than fixed, because a console line that repeats a sentence the code
has outgrown is worse than one that disagrees with it.

Read back on a live mount:

```
[refract-gridhosts] not drawn yet: the card's 3D tilt under the pointer and the
glare that sweeps with it; the back of the card
```

---

## The exported API

`grid/src/hosts.ts`, for the scene grid, the entity grids and the home rows:

| export | what it is |
|---|---|
| `Rect` | `{ x, y, w, h }` |
| `CardHostSpec` | `{ id, route, card: Rect, badgeRow: Rect }` |
| `CardHost` | one host: `.el`, `.place(spec)`, `.badgeRect()`, `.badgeText()`, `.remove()` |
| `CardHostLayer` | `new CardHostLayer(root)`, `.create(spec)`, `.destroy()`, `.el` |
| `CountChipType` | `'scene' \| 'image' \| 'gallery' \| 'group'` |
| `ChipTag` | `{ id, name?, sort_name? }` |
| `ChipHostView` | `{ key, el, kind: 'count' \| 'tags', type?, count?, tags? }` |
| `hostCapability()` | which of Stash's pieces this host can use, answered live |
| `CardChipHosts` | the React component: `{ chips: ChipHostView[] }`, renders every chip's piece into its own element and nothing into its own place |

The contract the caller keeps:

1. Make one `CardHostLayer` per grid, in a layer between the canvas and the
   hit layer, and one `CardHost` per visible card at mount rather than when
   the plate lands: a plugin's own observer answers a node the moment it is
   appended, and Ascension takes seconds to build its rank cache.
2. Call `place()` again when the plate reports where it drew the caption.
3. Include `host.el` in whatever walks the card's hover transform.
4. Publish `ChipHostView[]` to React only when the SET changes, and key the
   signature on a per-element serial, not on the chip's key.
5. Tell React the list is empty before the elements go, or a live portal is
   left writing into a detached node.
6. `route` is the entity's own path with its trailing slash, so the same host
   serves a scene grid (`/scenes/`) or a studio grid (`/studios/`).

---

## 2a. The rank only where the DOM card would have a banner. `5a9cba6`

The first full-page comparison found the host too generous. Ascension's
`processPerformerCard` gives up at `if (!ratingBanner) return false`, and
`PerformerCard.Overlays` renders a `.rating-banner` only when
`performer.rating100` is truthy, so on the theme's own card an unrated
performer never gets a badge at all. Given a banner unconditionally, the host
let the plugin answer for them out of `getPerformerGlobalRank`'s
one-past-the-end branch.

Measured on `/performers?sortby=name&perPage=40` at 1600, reduced motion, 24
canvas cards against the same 24 DOM cards:

| | before the gate | after the gate |
|---|---|---|
| cards with an identical rank, score and tooltip | 10 of 24 | **24 of 24** |
| badges drawn on the canvas | 24 | **10** |
| badges drawn on the DOM card | 10 | 10 |
| unranked cards carrying a canvas badge | **14** | **0** |

The 14 all read `Rank #493 of 492 performers (Ascended Score: 0.00) (Rating:
1/100)`, which refract.js already names a non-rank in
`sanitiseAscensionHeadRank` for the performer page. The host now reproduces
Stash's own condition instead of inventing one.

**The ten that do have a rank, against the DOM card's own, same run:** the
badge rides the caption row it is parked in at `dy 0` and a right edge of
0.00 to 0.01px on BOTH builds, its `dx` inside that row is within 0.01px on all
ten, and the ten drawn widths are identical to the DOM's to 0.01px
(24.41, 29.13, 32.23, 32.84, 35.95, 37.06, 38.11, 38.59, 38.80, 39.77, all
11.20 tall), which is what says the same text is drawn at the same size.

Where the canvas's own caption ROW sits differs from the DOM's by up to 6.4px
on one card of the ten (performer 201, canvas 485.42 against the DOM's 479.02):
that is the plate's caption placement against the DOM card's, it is in
`plate.ts` which this lane did not touch, and the canvas's own country link
sits at the same 485.42, so the badge is on the caption it belongs to either
way. Recorded as a pre-existing difference, not introduced here.

---

## 3. The hovered card's hit rect follows the tilted card. `0bd401e`

Relayed from the grid-tilt lane, after merging `entity-pages` at e058e20.
`grid/src/grid.ts`.

The hit layer stays untilted by ruling, but the drawn card does not stay inside
its own rect. Measured at 1600 with a real pointer held at each of the card's
four corners, on the merged build before this change:

| pointer at | rotateX, rotateY | drawn card | its hit rect | drawn outside the rect (L, T, R, B) | corners outside |
|---|---|---|---|---|---|
| top left | -5.47, 5.27 | 7.27, 128.85, 268.00 x 397.46 | 11.95, 134.58, 262.76 x 393.12 | 4.67, 5.73, 0.56, -1.39 | **2** |
| top right | -5.30, -5.23 | 11.47, 128.92, 267.82 x 397.52 | the same | 0.48, 5.66, 4.58, -1.26 | **2** |
| bottom left | 5.44, 5.26 | 7.29, 135.95, 267.97 x 397.47 | the same | 4.65, -1.36, 0.55, 5.72 | **2** |
| bottom right | 5.23, -5.23 | 11.51, 135.77, 267.74 x 397.56 | the same | 0.44, -1.19, 4.53, 5.63 | **2** |

And a real pointer walked across the gap between two cards at 3px steps, at the
cards' own mid height:

| x | before: which card | before: card 0's hit right edge | its drawn right edge |
|---|---|---|---|
| 273 | 0 | 274.71 | 276.26 |
| **276** | **none** | 269.66 (already reset) | 269.87 |
| 279 | 1 | | |

So the pointer sat on visible card at 276 and the card had already let go.

**The box is not centred on the card**, which is why a pad derived from the
width alone was not enough: a perspective projection moves the near edge
outward and the far edge in, so at the top-left corner the drawn card sticks
out 4.73 on the left and 8.29 on the top while sitting 0.62 and 1.17 INSIDE on
the right and the bottom. The grace reads the readout's position as well as its
size. The readout is in client coordinates and the hit layer's are the root's,
so `refreshAnchor` now caches the root's left edge as well as its top and the
conversion costs no layout read per frame.

**It is clamped to the gutter, on every edge.** The grown rect may take the
whole of the empty space between two cards, because the hovered card's own
picture reaches into it; it may not reach the neighbour's card.

After, same corners:

| pointer at | drawn outside the rect (L, T, R, B) | corners outside |
|---|---|---|
| top left | 0.01, 3.29, 0.01, 0.00 | **1** |
| top right | 0.01, 3.22, 0.02, 0.01 | **1** |
| bottom left | 0.01, 0.01, 0.01, 3.28 | **1** |
| bottom right | 0.01, 0.01, 0.01, 3.19 | **1** |

Left and right are exact. The 3.2 to 3.3px left on the vertical axis is the
clamp doing its job and nothing else: the row gutter is 10px, the drawn card
reaches 13.29px past its own top edge at the top-left corner, and the last
3.29 of that is over the card in the row above. Giving it would mean a click on
another card's visible pixels landing on this one. The DOM is more generous
here (a hovered `.grid-card` takes `z-index: 1000` and its transformed box does
overlap its neighbour's); this is the deliberate half-step.

**The hand-over is clean and claims nothing.** Same walk, after:

| x | which card | card 0 hit | card 0 drawn | card 1 hit |
|---|---|---|---|---|
| 270 | 0 | 14.69 to 276.22 | 14.70 to 276.24 | 279.66 to 532.31 |
| 273 | 0 | 14.78 to 276.25 | 14.78 to 276.26 | 279.66 to 532.31 |
| **276** | **0** | 14.86 to **276.27** | 14.87 to 276.28 | 279.66 to 532.31 |
| 279 | 1 | 17.00 to 269.66 | | 273.05 to 534.48 |

The hit rect tracks the drawn card to 0.01 to 0.03px at every step. Card 0's
grown rect never passes 276.27 and card 1's card begins at 279.66; card 1's
grown rect never passes 273.05 going the other way and card 0's card ends at
269.66. **Neither card's grace ever covers a pixel of the other's card**, and
the hand-over is monotonic: 0, then 1, with no step that belongs to neither.

## 4. Lite mode does not lift, in the picture or in the targets. Same commit

`15_lite.css` sets `body.refract-lite .grid-card:hover { transform: none
!important }` on the card, the scene card and the performer card alike, and the
canvas kept scaling 1.04. The fix is two halves: `applyTransform` in
`renderer.ts` (the tilt lane's file, taken here on the coordinator's word) and
`hoverTargets` in `grid.ts`. Both read `cfg.lite`, so the drawn card and its
targets cannot disagree about it.

Measured under lite at 1600, a real pointer moved onto card 0's centre:

| | at rest | hovered |
|---|---|---|
| hit rect, before | 17.00, 142.14, 252.66 x 378.00 | **11.95, 134.58, 262.76 x 393.12** |
| hit rect, after | 17.00, 142.14, 252.66 x 378.00 | **17.00, 142.14, 252.66 x 378.00** |
| the theme's DOM card | 17.03, 142.14, 252.66 x 377.98 | 17.03, 142.14, 252.66 x 377.98 |
| the DOM card's computed `transform` | | `none` |

And the DRAWN top edge, in rendered pixels, as the intensity-weighted centroid
of the absolute luminance gradient down a column band over the middle 40 per
cent of the card's width:

| | at rest | hovered | it moved by |
|---|---|---|---|
| canvas, before | 149.11 | 145.58 | **3.53** |
| canvas, after | 149.11 | **149.24** | **0.13** |
| the theme's DOM card | 151.39 | 151.30 | 0.09 |

The canvas card now holds its edge through a hover as the theme's does, to
0.13px against the DOM's own 0.09. The 2.28px between the two builds' resting
edges is where the plate draws the card's top under lite against where the DOM
card's is, which this lane did not touch; the number that matters here is rest
against hovered inside one build. `shots/lite-top-edge.png` is the six crops in
that order.

---

## What did not regress

All on the final build, through the dev plugin, `/performers?sortby=name&perPage=40`.

| | before (3c884e2) | after | 390 | resize sweep | lite | reduced transparency |
|---|---|---|---|---|---|---|
| live cards | 24 | 24 | 10 | 24 | 24 | 24 |
| card hosts | n/a | 24 | 10 | 24 | 24 | 24 |
| chip hosts | n/a | 24 | 18 | 44 | 24 | 24 |
| sub anchors | 39 | 39 | 24 | 59 | 39 | 39 |
| check targets | 24 | 24 | 10 | 24 | 24 | 24 |
| targets | 111 | 111 | 54 | 131 | 111 | 111 |
| overlapping target pairs | 0 | **0** | **0** | **0** | 0 | 0 |
| hit test (self at centre) | 65 of 67 | 65 of 67 | **29 of 29** | 74 of 76 | 65 of 67 | 65 of 67 |
| the host ever the hit-test result | n/a | **0** | **0** | **0** | 0 | 0 |
| document nodes | 647 | 1008 | 726 | 1270 | 1008 | 1008 |
| horizontal overflow | none | none | none | none | none | none |
| canvases | 1 | 1 | 1 | 1 | 1 | 1 |
| uncaught errors | 0 | **0** | **0** | **0** | **0** | **0** |

The resize sweep runs 1440, 968, 807, 600, 390 and back to 1600 in one
document with a settle at each stop. The two hit-test misses at the wide widths
are targets under the sticky toolbar and read the same on the build before this
lane.

**Three scroll cycles**, each assigning `scrollTop = scrollHeight`, waiting
900ms, assigning 0, waiting 900ms: the host count tracks the live-card count
exactly at every sample, 22 and 22 at the bottom and 24 and 24 at the top, on
every cycle, at both widths. The chip count lags the card count at the bottom
of a cycle (17 against 22 at 1600) because a card's chips exist only once its
plate has been baked, which is the same beat the sub-anchors have always had.

**The node cost.** 361 nodes over 24 cards. Seven of those per card are the
host itself (168), one per chip is its transparent face (24), and the rest is
Ascension's own badge markup on the ten cards that carry a rank (about 17
each), which the DOM card pays too. The tilt the merge brought in adds no DOM
nodes at all, so the whole difference is this lane's. The DOM grid on the same
page is 3,581 nodes for 40 cards against the canvas's 1,008 for 24.

## Closing checks

- **No writes escaped.** After the last run the server's `{ configuration { ui } }`
  holds 52 `refract` keys and none of `gridhostsGrid`, `webglPerformerGrid`,
  any `own*Page` key or anything else this lane seeded, at the top level or
  under `refract`. The user's own values are intact and are the ones the
  prescripts pinned AGAINST: `refract.pcPills` still `rating,age,o,scenes` (the
  runs pinned six slots and never wrote them), `refract.liteMode` and
  `refract.lightMode` still `0` (the lite runs pinned 1), `refract.accent`
  still `purple`, `refract.flourish` still `extravagant`,
  `refract.perfCardStyle` still `refract`, `refract.pcHideScore` still `1`,
  `refract.pcCountryMode` still `name`. The only swallowed operation in any run
  was stash-tv's own `ConfigurePlugin`.
- **No entity was written.** No heart was clicked in this lane and no
  favourite, o-count or rating was touched. Performer 1 reads `favorite: true`,
  `o_counter: 9`, `rating100: 91` and the same `custom_fields.hotornot_stats`
  it read before the lane started.
- `node --check refract.js` and `bash tools/lint/run.sh refract.js` exit 0
  before every commit; `tsc --noEmit` clean in `grid`, `pages-front`,
  `grid-scenes` and `grid-entities`; the Vite build clean; `grid/dist`
  committed with its source. `pages-front/dist` is unchanged, because this lane
  touched no file it bakes through.
- **The dev plugin has been removed.** See the final message.

## What is left, and what needs the overseer

1. **refract.js's Performer list switch still names four gaps** and two of them
   are closed. The clauses to strike are "the Ascension rank" and "the hover
   lists behind a card's counts"; the tilt and back lanes close the other two.
   `knownGaps` in `grid/src/settings.ts` is already truthful and carries a
   comment pointing here.
2. **The theme's own DOM performer card has no hover list on its tag pill**,
   and the canvas card now has one. That is the canvas ahead of the DOM card
   rather than behind it, and the DOM card could take the same treatment: its
   tag pill is a plain readout precisely because refract.js could not forward a
   popover it did not own, and `PluginApi.components.HoverPopover` is the door
   that was missing. A ruling, not a fix this lane can make.
3. **The chip layer is one card-plugin door, not two.** `hosts.ts` gives a
   third party the performer card's anatomy; the scene grid's F6 host gives it
   the scene card's, in its own file. They should become one module when the
   third grid wants it.
4. **A floating tier's per-frame bob is still not followed** by the hit layer
   or by the host, so the Ascension read-out on a Legendary or Perfect card
   sits at the card's resting row while the drawn card bobs 4 to 12px around
   it. It is the ledger row grid-fixes-5 opened, now with one more rider.
   Under reduced motion the tiers do not float at all.
5. **The tag list is 1,948px tall on a performer with 34 tags**, portalled to
   the body and with no inner scroll. That is Stash's own popover behaving as
   Stash's own popover; 6.8 rule 2 is about popovers Refract injects. Recorded
   because the canvas is now the surface it opens over.
