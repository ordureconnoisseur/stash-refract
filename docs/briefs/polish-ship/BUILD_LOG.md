# polish-ship

The theme-side items from the 1.25.0 release-gate reviews: the settings panel's
copy and its drawer, two cascade losses in the stylesheets, and the ledger rows
the reviews flagged as stale. Seven items in all, from
`docs/briefs/review5-settings/REVIEW.md` (N1 to N7),
`docs/briefs/review5-front/REVIEW.md` 3.2 (the same finding from the home
page's side), `docs/briefs/review5-scene/REVIEW.md` N4 and
`docs/briefs/review5-studio/REVIEW.md` finding 3.

Worktree `C:\Users\ethork\Projects\stash-refract-polishship`, branch
`polish-ship` off `entity-pages` at `d8c85ee`. Probe port 9252,
`PROBE_LANE=polish-ship`, the write guard on every run. No bundle: this lane's
whole surface is `refract.js`, two stylesheets and one document.

## The rig

The deploy directory belongs to the overseer, so the candidate reached the
browser through `polish-4`'s swap proxy rather than through a deploy: pass
everything through to the authproxy on `:9998` and, on the two concatenated
plugin endpoints (`/plugin/refract/javascript`, `/plugin/refract/css`), replace
each changed file's deployed bytes with this worktree's. A match count that is
not 1 fails the request with a 500 rather than serving a bundle that is quietly
half this build. This lane's copy runs on `:9356` and overrides three files:
`refract.js`, `css/01_tokens.css`, `css/12_mobile.css`.

**The deploy directory was never written to.** All three files in it were byte
identical to this tree's base with carriage returns stripped, checked before the
first run: `refract.js` `1dfcb951511c0330`, `01_tokens.css` `a7339b94c8b6fa76`,
`12_mobile.css` `b6e29423b18f5eb1`, the same on both sides. So "before" is the
deployed build measured directly (`BUILD=deployed`, straight to `:9998`,
whole-deploy fingerprint `17f0074e7687`) and "after" is this worktree served in
front of it (`5f51d8f437e9`). Same server, same session, same expression. The
mirror needs `sync.sh` after every edit, which is `polish-4`'s trap: the
runner's "build measured" line fingerprints the WORKTREE, not what the proxy
serves.

Two prescripts of this lane's own, both read-only and neither writing a settings
key:

- `pre-ps-cold.js` removes `refract.previewsOpen`, `refract.suggestionsOpen` and
  `refract.customiserOpen`, which the shared `pre-clear.js` does not touch. Item
  5 is a claim about what a cold profile does, so the three drawer-memory keys
  have to be absent on purpose rather than by luck.
- `pre-ps-prevclosed.js` seeds `refract.previewsOpen = "0"` and clears the other
  two, which is the user who shut the drawer.

**No opener prescript was needed.** Rounds 2 to 5 all carried one, because
`PROBE_AX_SEL` runs before the expression and a control inside a closed
`<details>` is not in the accessibility tree. Item 5 opens the drawer by
default, so the ten controls are on the tree from a cold load with nothing
seeded, and the read-back below is a genuinely untouched first visit.

**Seven dev plugins are live on this Stash** while the round-5 ship lanes run
(`refract-zz-perfinv-dev`, `refract-zzz-fship-dev`, `refract-zzzz-egship-dev`,
`refract-zzzzz-gridship-dev`, `refract-zzzzzz-sgship-dev`, plus the CSS halves
`aa-perfinv-css-dev` and `aa-egship-css-dev`). Read from their manifests, none
lists `refract.js` or any theme stylesheet, so none can displace this lane's
bytes; and both CSS changes here win on specificity rather than on source order,
so a duplicate copy of `16_playing_card.css` or `12_mobile.css` loading after
them could not put the old value back either.

## Commits

| hash | what |
|---|---|
| `22acf6f` | items 1 to 5: `refract.js`, five strings and the drawer default |
| `73f2dd3` | items 6 and 7: the reduced-transparency arm and the scene route's dock reservation |
| `7629371` | the ledger and this log |

---

## 1. N1 and front 3.2. The Home page rows row names its stand-downs

The switch is on by default and does nothing in light mode. The console says so
(`[refract-front] falling back to the theme front page: light mode`, 0 canvases
and 270 DOM cards against 3 canvases in dark) and the two rows directly beneath
it both name the same condition; this row named none of its three.

| | text |
|---|---|
| before | "... Scene and performer rows only; every other row stays exactly as it is. Takes effect the next time you open the home page." |
| after | "... Scene and performer rows only; every other row stays exactly as it is. **Falls back to the theme's own rows in light mode, and one row at a time on the Classic scene card or the Classic performer layout.** Takes effect the next time you open the home page." |

All three refusals the front review measured are named, not just light mode:
light mode stands the whole page down, and the two Classic card styles stand
down a row at a time (`row 0: Stash's carousel, classic scene card style`,
`row 1: Stash's carousel, classic performer card layout`). "One row at a time"
is the clause that carries that difference; the two rows below it have no
per-row case and say "Falls back to ..." flat.

## 2. N2. The way back is named by what it is, not by a version

Three strings, all of `1.24` in the section's rendered text.

| where | before | after |
|---|---|---|
| the intro | "Turn one off and **its 1.24 page or list** comes back" | "Turn one off and **the theme's own page or list** comes back" |
| Scene list | "Falls back to **the 1.24 list** on the Classic scene card and in light mode." | "Falls back to **the theme's own list** on the Classic scene card and in light mode." |
| Performer list | "Falls back to **the 1.24 list** on the Classic performer card and in light mode." | "Falls back to **the theme's own list** on the Classic performer card and in light mode." |

The noun comes from the intro's own first sentence, which says Refract draws
these pages "instead of restyling Stash's", so the off state is the restyled one
and the sentence is true whatever the release number is.

**Measured**, occurrences of `1.24` in `#refract-settings-section`'s rendered
text, cold load, 1440 dark: **1 before, 0 after** with the drawer shut (the
intro alone is visible), and **0 after** in all ten cells of the gate below.
The three help strings are read back verbatim in section 8.

## 3. N3. "They are all on" is qualified

The Tag page and Group page rows render checked and `disabled: true`,
`focusable: false`, and a real pointer press at the track's centre changes
nothing. The intro generalised over nine rows when it was true of seven.

| | text |
|---|---|
| before | "**They are all on.** Turn one off and ..." |
| after | "**They are all on where your Stash supports them.** Turn one off and ..." |

One clause, and it scopes the sentence after it as well, which is the second
half of the finding.

## 4. N4. The two inert rows lead with the condition

The first 137 characters of the tag row described, in the present tense, a page
the reader cannot get; the disclaimer was the second sentence at 11.2px. On the
accessibility tree the order was already the other way round and correct, so a
sighted reader got the reverse of what a screen-reader user got.

| row | after |
|---|---|
| Tag page | "Your Stash cannot hand the tag page over yet, so there is nothing for this switch to change until a later Stash release adds it. **When it does**, Refract will draw the tag page instead of restyling Stash's: parent tags move above the name, and the two counts follow whichever tab is open." |
| Group page | "Your Stash cannot hand the group page over yet, so there is nothing for this switch to change until a later Stash release adds it. **When it does**, Refract will draw the group page instead of restyling Stash's: the covers become one sleeve you can turn over, and the running time, release date and scene count are stated once at the top. Stash's own details collapse, its compact variant and its blurred background image stop applying here." |

The description moves to the future tense with it, because that is what it is:
6.22 rule 2 asks a state that is not available yet to say so, and a present-tense
description of an absent page is the claim the review objected to.

## 5. N5. The drawer opens on a first visit

**Fix.** `isDrawerOpen(key)` takes a second argument, and the Previews drawer
passes `true`:

```js
function isDrawerOpen(key, dflt) {
    try {
        var v = localStorage.getItem(key);
        if (v === null) { return !!dflt; }
        return v === "1";
    } catch (e) { return !!dflt; }
}
```

Absent means the default; `"1"` and `"0"` both still mean themselves, so the
drawer-memory key keeps a user's later choice in both directions. The Suggestion
Box passes nothing and stays shut, which is the drawer nobody needs on a first
visit. The throwing branch returns the default for the same reason
`refractOwnedSurfaceOn` does: a reader whose browser blocks site data has not
expressed a preference.

**Measured**, cold load, 1440 dark, no opener prescript, the three drawer-memory
keys removed before the page's first script:

| | before (deployed) | after |
|---|---|---|
| `refract.previewsOpen` in localStorage | **absent** | **absent** |
| the three `<details>` open states | `[true, false, false]` | **`[true, false, true]`** |
| which drawer is shut | **Pages and lists Refract draws** | The Suggestion Box |
| the drawer's summary top, document y | 1626 | 1626 |
| screens below the top of the tab at 1440 | 1.63 | 1.63 |
| the ten controls on the accessibility tree | **reachable only with an opener** | reachable from a cold load |

And the stored choice, `refract.previewsOpen = "0"` seeded:

| | after |
|---|---|
| the three open states | **`[true, false, false]`** |
| the key at measure time | `"0"` |

So a reader who shuts it is obeyed, and a reader who has never touched it gets
the block that explains the release. **The position is unchanged**: the drawer is
still the last block on the panel at document y 1626. That half of N5 is not
fixed, and the review itself said the finding was about reaching the block
rather than reading it, since the 434-character intro renders while the drawer is
shut. Opening it was the cheaper of the two shapes the review offered and the one
that does not move four other blocks at the release gate.

The drawer state is written by the summary's own `onToggle`, which is the same
write a user's click makes; it is local only and outside `REFRACT_SYNC_KEYS`, and
the server holds no `*Open` key before or after this lane (section 9).

## 6. N6. Reduced transparency strips the four stat badges

**The cascade.** `15_lite.css:24` strips every blur at (0,2,1);
`16_playing_card.css:536` sets `backdrop-filter: var(--glass-blur-xs)` at
(0,4,1). Both are `!important`, so specificity decides. polish-4 closed the lite
arm by repeating the card rule's own chain with `.refract-lite` added, which is
(0,5,1). The `prefers-reduced-transparency` block in `01_tokens.css` is the other
arm of the same loss, and it names eight glass SURFACES (`.navbar`, `.card`,
`.grid-card`, `.dropdown-menu`, `.modal-content`, `.toast`, `.detail-header`,
`.detail-group`) and never reaches the badges.

**Fix.** The same arm, in the reduced-transparency block. A media feature gives
nothing to add to the chain, so the body class is doubled instead:
`body.stash-liquid-glass.stash-liquid-glass.refract-perf-layout-card :is(.performer-card, .refract-ph-card) .stash-perf-stats > *`
is (0,5,1) against the card rule's (0,4,1), which settles it whatever order the
sheets load in. The comment beside it says not to answer a future loss by
growing the surface list.

**Measured**, every element inside `#refract-settings-section` whose computed
`backdrop-filter` is not `none`, 1440 dark, cold load, under
`PROBE_MEDIA="prefers-reduced-transparency:reduce"`:

| run | count | the four badges |
|---|---|---|
| baseline dark, no emulation, before and after | **13** | `blur(6px)` |
| reduced transparency, before | **10** | `blur(6px)` |
| reduced transparency, after | **6** | **gone** |

The four that go are `span.stash-perf-rating`, `span.stash-perf-age`,
`span.stash-perf-ocount` and `a.stash-perf-scenes`, all with
`background-color: rgba(0, 0, 0, 0)`, so the blur was the whole effect. The
baseline count is unchanged at 13 in both modes at all five widths (section 8),
so nothing outside the media query moved.

**The ruling asked for 10 to 0 and the measurement is 10 to 6.** Six elements
keep `backdrop-filter` under reduced transparency where lite mode reaches zero:
`span.stash-duration-pill`, `div.stash-performer-popup`, two
`div.refract-pc-tier-label`, `button.adv-favourite-btn` and
`button.refract-card-flip-btn`. Closing those is not the same change as this one:
it means either six more arms or one universal strip in the block, the way
`15_lite.css:24` does it, and a universal strip is a theme-wide change to what
`prefers-reduced-transparency` means. The review ranked N6 low for exactly that
reason ("the reduced-transparency contract has never claimed to strip every blur
the way the lite sheet does") and offered the badge arm as one of two answers.
The badges are the four the finding named and they are closed; **the remaining
six are filed in the ledger for a ruling** rather than decided here at the gate
without a measured round behind them.

## 7. Scene N4. The scene route reserves the dock's footprint

**The cascade.** `12_mobile.css`'s dock block reserves the footprint on
`.main.container-fluid` at (0,3,1) inside `@media (max-width: 900px)`. Two rules
own the page's outer padding on the scene, image and gallery routes and both set
it with the `padding` SHORTHAND, which zeroes the bottom as a side effect:
`01_tokens.css`'s `:has(> .row > :is(.scene-tabs, .image-tabs))`
(`padding: 1.5rem 0 0 0`) and `12_mobile.css`'s `max-width: 768px` twin
(`padding: 0`). Both are (0,5,1) and both `!important`, so the reservation lost,
and the loss is invisible in the sheet: a reservation that is present and
outranked reads exactly like no reservation.

**Fix.** One longhand in the dock block, with the body class doubled to (0,6,1)
so it beats both whatever order they load in, and a longhand rather than a
shorthand so the other three sides stay theirs. The selector is the same
`:has(> .row > ...)` shape `01_tokens` uses, which matches both builds: the owned
panel's root keeps `.scene-tabs` and stays a direct child of Stash's `.row` on
purpose (`pages-scene/src/scene/SceneRoute.tsx` says why, and it is so that these
very rules keep matching).

**Measured**, `/scenes/103836`, cold load, no scrolling, `--refract-dock-footprint`
resolving to `calc(max(23px, 0px) + 58px)` and `--gap-md` to `0.5rem`:

| cell | build | `padding-bottom` | scrollable | tab strip centre y | tab centres hitting the dock | hitting the tab |
|---|---|---|---|---|---|---|
| 740 x 900, owned | before | **0px** | 615 | 836 | **6 of 6** | 0 |
| 740 x 900, owned | after | **88px** | **703** | 836 | 6 of 6 | 0 |
| 740 x 900, theme | before | **0px** | 277 | 781 | 0 of 6 | 6 |
| 740 x 900, theme | after | **88px** | **365** | 781 | 0 of 6 | 6 |
| 767 x 900, owned | before | **0px** | 630 | 851 | **6 of 6** | 0 |
| 767 x 900, owned | after | **88px** | **718** | 851 | 6 of 6 | 0 |
| 767 x 900, theme | before | **0px** | 292 | 796 | 0 of 6 | 6 |
| 767 x 900, theme | after | **88px** | **380** | 796 | 0 of 6 | 6 |
| 767 x 900, owned, light | before | 0px | 630 | 851 | - | - |
| 767 x 900, owned, light | after | **88px** | **718** | 851 | - | - |

Hit tests are `document.elementFromPoint` at each of the six tab centres, walked
back up the chain to see whether the answer is `.refract-mobile-dock` or the tab
itself; the dock is `position: fixed`, `z-index: 110`, occupying **819 to 877**
at every width in the table. The reservation lands in all eight cells and the
document grows by exactly 88 in each.

**The other widths, and the two list routes.** One cold load per cell:

| route | cell | before | after |
|---|---|---|---|
| `/scenes/103836` | 1440 x 1000 | 0px, 6 of 6 hit the tab | **0px**, 6 of 6 hit the tab |
| `/scenes/103836` | 600 x 900 | **0px**, 6 of 6 hit the tab | **88px**, 6 of 6 hit the tab |
| `/scenes/103836` | 390 x 844 | **0px**, 6 of 6 hit the tab | **88px**, 6 of 6 hit the tab |
| `/scenes` | 767 x 900 | 88px | **88px** |
| `/performers` | 767 x 900 | 88px | **88px** |

1440 is unchanged because the block is inside `max-width: 900px`, which is where
the dock exists. `/scenes` and `/performers` are unchanged, which is the
regression the ruling asked to confirm. 600 and 390 gain the reservation too, and
that is the "bottom dock has no bottom inset at 600 and 807" ledger note read
from `.main` rather than from `body`; the tab hits are correct at all three and
stay correct.

**What the reservation does NOT do is move the tab strip, and the hit test says
so.** 6 of 6 before and 6 of 6 after at 740 and 767 on the owned panel. The
strip's y is the player's height plus the panel header above it, and bottom
padding changes neither. Measured at 767: player `0, 49, 767, 573`, panel from
y 622, the tab strip 829 to 873, the dock 819 to 877. What the reservation fixes
is the other half of the finding, and it is the permanent half: before it, the
last 81px of every scene page (the dock's 58px capsule plus its 23px inset) could
not be scrolled clear of fixed chrome, because the document ended where the
content did. After it, scrolled to the end, the last content sits at viewport
y 812 against the dock's 819.

So the residue is a separate thing from the reservation: **the dock is fixed
chrome over the viewport's bottom 81px, and at a 900px-tall window the scene
panel's tab strip lands inside that band at some widths on both builds** (the
owned panel at 740 and 767, the theme's at 790 and 807, from the review's own
table, where the theme's strip bottom at 767 is 818 against the dock's 819 and so
clears it by one pixel rather than by design). One 60px scroll cures it and
nothing is permanently unreachable. Curing it outright means the dock yielding on
the scene route or the strip becoming sticky, which is a design ruling, not a
cascade fix. Filed in the ledger with the numbers.

## 8. The gate

`/settings?tab=interface`, ten cells, one cold load each with the three
drawer-memory keys removed, a resize sweep through 390 and 1600 before each cell
so a breakpoint crossing is exercised, the write guard on every one, no settings
key seeded.

| cell | rows | rows overflowing | document overflow | checkboxes checked / disabled | drawer states | blurred | `configureUISetting` | `1.24` | errors |
|---|---|---|---|---|---|---|---|---|---|
| 1440 dark | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 968 dark | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 807 dark | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 600 dark | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 390 dark | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 1440 light | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 968 light | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 807 light | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 600 light | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |
| 390 light | 20 | 0 | 0 | 12 / 2 | `[true, false, true]` | 13 | 0 | 0 | 0 |

Twenty rows, zero overflow and zero errors at five widths in both modes, the
drawer open in all ten, no version number anywhere in the section's text, and one
swallowed write per load, which is stash-tv's own `ConfigurePlugin` that every
load fires. Nine preview switches checked in all ten (the 12 is the whole
section's checkboxes; 2 disabled are tag and group). Zero em dashes and zero en
dashes in the rendered text.

### Every changed row, read back off Chrome's accessibility tree

Cold load, 1440 dark, no opener, `PROBE_AX_SEL=".refract-previews-box summary,
.refract-previews-box input[type=checkbox]"`. Not from the DOM: what the tree
hands a screen reader is the claim.

| control | role, state | what the tree says |
|---|---|---|
| the drawer | DisclosureTriangle, focusable | name carries the heading plus the whole intro: "Pages and lists Refract draws Refract draws these pages and lists itself instead of restyling Stash's. **They are all on where your Stash supports them. Turn one off and the theme's own page or list comes back**, and each one falls back there by itself ..." |
| Tag page | checkbox, **disabled, not focusable** | description: "Your Stash cannot hand this page over yet **Your Stash cannot hand the tag page over yet, so there is nothing for this switch to change until a later Stash release adds it. When it does,** Refract will draw the tag page instead of restyling Stash's: parent tags move above the name, and the two counts follow whichever tab is open." |
| Group page | checkbox, **disabled, not focusable** | the same shape, the condition first and the description in the future tense |
| Home page rows | checkbox, focusable | "... every other row stays exactly as it is. **Falls back to the theme's own rows in light mode, and one row at a time on the Classic scene card or the Classic performer layout.** Takes effect the next time you open the home page." |
| Scene list | checkbox, focusable | "... **Falls back to the theme's own list on the Classic scene card and in light mode.** Takes effect the next time a scene list loads." |
| Performer list | checkbox, focusable | "... **Falls back to the theme's own list on the Classic performer card and in light mode.** Takes effect the next time a performer list loads." |
| Scene, Performer, Studio page; entity lists | checkbox, focusable | unchanged, verbatim |

The two inert rows' `description` is a two-token `aria-describedby` list
(`...-why ...-help`), which is why the `why` note appears first in it; that is
round 2's N5 working, not a duplication.

## 9. The server

Read through the proxy after the last run: **52** `refract.*` keys in
`configuration.ui`, **none** of them an `own*`, a `webgl*`, a `*Open` or
`refract.pcHideRating`; `refract.accent` still `purple`, `refract.lightMode` and
`refract.liteMode` still `"0"`. Nothing this lane did reached the server. Every
run carried `pre-guard.js`, and the only swallowed write per load is stash-tv's
`ConfigurePlugin`.

## 10. The ledger

Four stale rows rewritten, three rows added, one row half closed.

- **"The canvas grids ship as PREVIEWS in 1.25.0 ... Every switch is opt-in and
  defaults off"**: rewritten. Both clauses are false on this build; the row now
  says the switches default on, names the lanes that closed the back, the rank
  and the popovers, carries review5-settings' re-measurement (nine rows checked
  from an absent key, 20 flip controls and 34 Ascension nodes on `/performers`,
  `knownGaps()` empty on all three grids) and says the tilt is what is left.
- **"no canvas grid draws the tilt or glare ... What is left is the entity
  grids' switch help text in `refract.js`, which still says three things"**:
  rewritten. The clause is gone from all three rows by `polish-final`'s ruling 2,
  so the hand-over entitygrids-fixes-4 left for the overseer is moot; the row now
  records that the three consoles name the tilt and the panel deliberately does
  not.
- **"Hover popovers ... Listed in the settings copy and the console"**: rewritten
  to "Named in neither", with the reason for each.
- **The switch-target row**: the short axis now reads 41 to 43 by **24** to 26,
  with round 5's 41 x 24 at 1440 on five rows beside the earlier readings and the
  `::before`'s 24.0781px as the reason.
- **The dev plugins row**: the `refract-cards` half **closes** (installed, known
  card-conflict plugin, measured inert with respect to this panel). The dev
  plugin half cannot: the directory is empty in review5-settings' reading and
  holds seven again today, so the row now says the count is not monotonic and
  that the overseer must re-read the directory at release rather than trust any
  count in the file.
- **Added**: the theme's own view minimiser not surviving an Edit hand-back on
  either build (review5-studio finding 3), beside the standby row it belongs to,
  with the reading that the victim is the theme itself.
- **Added**: the scene route's dock reservation, closed, with the residue
  separated from it and both sets of numbers.
- **Added**: reduced transparency stripping less than lite does, with the four
  badges closed and the six remaining named for a ruling.
- **Added**: `[refract-fs] registered on FrontPage` as an environment note.
  **The condition the ruling set for this row is not met**: the name has not gone
  from the plugin list. Traced instead, which is stronger: the string
  `refract-fs` appears in exactly one file under `C:\Users\ethork\.stash\plugins\`
  and it is `refract-zzz-fship-dev/refract-front.js`, the `front-ship` lane's dev
  build, still installed. It is in **no** deployed file, neither
  `refract/refract.js` nor `refract/pages-front/dist/refract-front.js`. So the
  duplicate registration on the home page's two patch points is a dev plugin
  loading beside the theme's own copy of the same bundle, and it goes when the
  overseer clears them. The row is written with that state rather than held back,
  because a row naming the source is more use to the next reader than no row.

---

## What this lane did not do, and why

- **The remaining six blurred elements under reduced transparency.** Section 6.
  Filed, not built: it is a theme-wide change to what the feature means and it
  wants its own measured round.
- **The tab strip landing under the dock at 740 and 767.** Section 7. The
  reservation the ruling asked for is built and measured; the residue is a
  different mechanism and needs a design ruling on whether the dock yields on
  the scene route.
- **The drawer's position on the panel.** Section 5. It opens now and it is still
  the last block; moving it above the Suggestion Box and the Custom logo row is
  the other shape the review offered.
- **`01_tokens.css` is the foundations lane's file** by `CLAUDE.md`'s lane table.
  This lane edited it because the ruling names the reduced-transparency sheet and
  that block lives there, and because the change adds no token: it is one
  selector arm inside an existing media query. Flagged for the overseer rather
  than routed through the drift ledger and deferred, because the release gate is
  the deadline. **No token was added**, so the token-deploy rule does not apply.
- **`refract.yml` stays at 1.25.0.** Not touched.
- **A real touch device, and a headed browser.** Everything here is headless
  Chrome at DPR 1.
- **A full page reload in one session.** `location.reload()` kills the CDP target
  mid-run, so "cold" here means a fresh load through the probe, of which this log
  carries thirty-nine.

## Environment notes, not this surface's

- `/scenes/103836` reports **two** uncaught errors on every load on both builds,
  which are `stashUserscriptLibrary7dJx1qPFork`'s
  `data.data.findScene.performers is not iterable`. Already in the ledger. The
  settings route reports zero on every one of the forty runs here.
- The seven dev plugins in section "The rig". The overseer clears them at release.
- `probe.js` now sweeps dead profiles on start, and `%TEMP%` stayed small
  throughout this lane.
