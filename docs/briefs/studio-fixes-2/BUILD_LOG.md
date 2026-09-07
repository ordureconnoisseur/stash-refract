# Studio page fixes, round 2: build log

The lane that answers `docs/briefs/review2-studio/REVIEW.md` (reviewer
branch `review2-studio`, commit 9e29bcf). Worktree
`Projects\stash-refract-studiofix2`, branch `studio-fixes-2`, off
`entity-pages` at 9e29bcf. Eight findings, all fixed.

## Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998`, real database, `StudioDetailsPanel` door |
| Stash B | the throwaway develop build at `http://localhost:9992`, disposable database, `StudioPage` door |
| Theme build beside the bundle | `C:\Users\ethork\.stash\plugins\refract\`, `DEPLOYED_FROM.txt` ends `FULL TREE 8f08057 entity-pages 2026-09-07 01:03`; never written from this lane |
| Baseline check | `pages-studio/dist/*`, `css/04_filters.css`, `css/08_misc_mid.css`, `css/10_pills_badges.css`, `css/14_light.css`, `css/18_entity_pages.css` in this worktree matched the deployed copies byte for byte with `\r` stripped before any edit, so every "before" number is this tree's own state |
| Bundle measured | this lane's two dev plugins, `refract-studio-dev` (script) and `aaa-refract-studio-dev-css` (stylesheet), on BOTH servers |
| Probe | private copy of `probe.js` + `stamped.sh` on port 9249, `PROBE_LANE=studio-fixes-2` |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`, one seed (`pre-ownStudioPage-on.js` or `-off.js`), then `pre-onepatch.js` |
| Probe addition | `PROBE_HOVER=<selector>` (a real pointer through `Input.dispatchMouseEvent`) written into the private copy again, because the shared `tools/measure/probe.js` still does not carry it. Finding 1's hover half cannot be measured without it. Ledger row updated. |
| Studios used | A: 464 Brazzers, 458 TeamSkeet, 505 Anal Vids, 515 ManyVids, 756 1By-Day, 49, 50, 347, 1839. B: 1 Meridian, 23 Ferrule Group, 30, 46, 47 One By Day |

**Nothing was written to either database.** The guard was on for every
run. Across every run on A it swallowed one `ConfigurePlugin` from
stash-tv per load; on B one `configureUISetting` per load, which is the
seeded key being pushed and refused. After the lane finished,
`{ configuration { ui } }` on A holds 53 `refract.*` keys and not one is
an `own*Page` or a `webgl*`; B's `refract` object is empty.

### The two dev plugins, and proving the hand-over

The theme ships this bundle, so both halves are loaded twice while the
lane works. `refract-studio-dev` sorts after `refract` and so loads
first, which makes its patch the outer one; `aaa-refract-studio-dev-css`
sorts before `refract` and so loads last, which makes its rules win
ties. Both were installed on A and on B.

That leaves one ambiguity the template names: a hand-over to `next`
would land on the theme's older copy of the same component and look
exactly like a hand-over that did not happen. `pre-onepatch.js` wraps
`PluginApi.patch.instead` and drops every registration of `StudioPage`
and `StudioDetailsPanel` after the first, and reports the count. Every
run in this log reported **2 dropped** and `["StudioPage",
"StudioDetailsPanel"]` registered, so `next` was Stash's own component
throughout.

Measured sheet order on A, which is the other half of the rig:
`.../plugin/refract/css` then `.../plugin/aaa-refract-studio-dev-css/css`.
Two other lanes' dev CSS plugins (`aa-perffix2-css-dev`,
`aa-gridfix3-css-dev`) load after mine; neither carries a `.refract-sr`
selector, and every rule this lane changed is at (0,4,1) or deeper with
`!important`, so nothing of theirs can tie one.

### What a CSS dev plugin cannot show

Findings 1, 2 and 7 are the bundle's own stylesheet, so the dev CSS
plugin measures them directly. Finding 6 is the theme's three files and
is mostly a REMOVAL: a declaration ceasing to match. A plugin that loads
later can win a tie and cannot do that. So finding 6 was measured by
rewriting those exact rules in place through CSSOM, in the theme's own
sheet and at their own positions, with no `!important` added and nothing
injected, and the run asserts each rewrite landed before it reports. The
same technique the round-1 lane used for its tab-strip fix.

---

## Finding 1. The action row's ground lost in dark, and Auto tag shipped a blur

`6e2f4b0`, `pages-studio/src/styles/cascade.css`.

**Cause, confirmed rather than read.** A scan of all 18 sheets (10,749
rules, 0 unreadable) for every rule that sets a background or a backdrop
filter and matches one of the three buttons returns, in order of weight:

| Sheet | Selector | Specificity | Sets |
|---|---|---|---|
| `refract/css` | `body.stash-liquid-glass .details-edit .btn.btn-secondary` | (0,4,1) | `background: var(--glass-bg) !important`, `backdrop-filter: var(--glass-blur-md)` |
| `refract/css` | `body.stash-liquid-glass .details-edit .btn.btn-primary` | (0,4,1) | `background: var(--accent-tint) !important` |
| `refract-studio.css` | `body.stash-liquid-glass .refract-sr-action-row .btn-primary, .btn-secondary` | (0,3,1) | the composite, `!important` |

Both `!important`, so specificity decided and 08 won by one class. The
light arm carried `.refract-light` and so already tied, which is why the
row was one design in light and another in dark from one pair of rules
meant to be symmetric.

**Fix.** One class deeper on the shared arm
(`.refract-sr-action-row .btn.btn-primary`, `.btn.btn-secondary`), which
ties 08 and wins on order because `pages-studio/dist/refract-studio.css`
is the last stylesheet in `refract.yml`. No new `!important`. The same
arm clears the inherited `backdrop-filter` with a plain declaration,
because 08 does not set that one `!important`.

Two more rules came with it, both found by measuring rather than by the
review:

- **Hover was the theme's in both modes.** 08's
  `.details-edit .btn.btn-primary:hover` (0,5,1) and
  `.btn.btn-secondary:hover:not(:disabled)` (0,6,1) beat the composite,
  so the ground changed under the pointer. The new hover arms match
  those specificities and use 6.5's own hover step (0.12 to 0.22) rather
  than a new value.
- **Delete had no light hover arm at all**, so in light it hovered from
  `rgba(255,255,255,0.72)` onto `rgba(0,0,0,0.45)`: the dark ground in
  light mode, from this file's own rule.

**Measured**, 464 at 1600, both modes, resting and with a real pointer on
each button.

Resting, dark:

| Button | before bg | before backdrop | after bg | after backdrop |
|---|---|---|---|---|
| Edit | `rgba(168,85,247,0.12)` | none | `rgba(0,0,0,0.45)` + accent glaze | none |
| Auto tag | `rgba(255,255,255,0.06)` | **`blur(14px)`** | `rgba(0,0,0,0.45)` + accent glaze | **none** |
| Delete | `rgba(0,0,0,0.45)` + danger glaze | none | unchanged | none |

Resting, light: all three were already `rgba(255,255,255,0.72)` and stay
there; Auto tag's `blur(14px)` is gone in light too, which the review
did not report because it only read dark.

Hover, before then after:

| Mode | Button | before | after |
|---|---|---|---|
| dark | Edit | `rgba(168,85,247,0.2)`, no base | base + accent 0.22 |
| dark | Auto tag | `rgba(255,255,255,0.1)`, blur | base + accent 0.22, no blur |
| dark | Delete | base + danger 0.24 | unchanged |
| light | Edit | `rgba(147,51,234,0.2)`, no base | base + accent 0.22 |
| light | Auto tag | `rgba(255,255,255,0.7)`, blur | base + accent 0.22, no blur |
| light | Delete | **`rgba(0,0,0,0.45)`** + danger 0.24 | `rgba(255,255,255,0.72)` + danger 0.24 |

Contrast from rendered pixels, ground = the modal colour inside each
button's own box, ink = the computed colour composited over it:

| | Edit | Auto tag | Delete |
|---|---|---|---|
| 464 dark, before | 6.70 | 15.03 | 6.54 |
| 464 dark, after | **7.01** | **15.69** | **6.54** |
| 464 light, before | 10.19 | 14.95 | 7.76 |
| 464 light, after | **10.21** | **15.00** | **7.72** |
| 1839 dark, before | 6.64 | 14.97 | 6.48 |
| 1839 dark, after | **6.99** | **15.64** | **6.48** |

All six over 4.5 before and after; the darker ground raised dark and left
light where it was. Zero console errors on every run.

![action row, before and after, dark then light](shots/cmp-actionrow.png)

---

## Finding 2. Eight size and weight pairs on a studio with an alias

`6e2f4b0`, `pages-studio/src/styles/studio.css`.

The two elements at 11.2px were `.refract-sr-alias-chip` at 500 and
`.refract-sr-kin-more` at 600. **The chip is the one that cannot move.**
`10_pills_badges` defines the house chip as 24px, `--fs-sm`, weight 500,
`--fill-3`, hairline rim, and the alias chip is that recipe written out
by hand; finding 6 puts the band's tag chips on the same recipe, so a
600 alias chip would have reopened finding 6 in the same band. So the
disclosure took 500. What tells it apart from a chip is `--accent-ink`
and the hover underline, which is what a text control is told apart by
anyway.

**Measured** on 505 (one alias) and 464 (none), 1600, dark and light,
every text leaf in the band grouped by size and weight:

| | before | after |
|---|---|---|
| 505, size/weight pairs | **8** | **7** |
| 505, `.refract-sr-alias-chip` | 11.20 / 500 | 11.20 / 500 |
| 505, `.refract-sr-kin-more` | 11.20 / 600 | **11.20 / 500** |
| 464, size/weight pairs | 7 | 7 |

Identical in dark and light. The seven on 505 after are 28/600, 17.5/600,
12.88/400, 12.25/600, 12.25/400, 11.2/500, 10.08/600, which is 3.5 rule
2's six or seven.

The new description disclosure (finding 7) took the same value, so it
does not put the pair back. That leaves the studio page's More at 500
against the group page's at 600, which is a cross-page question and is
now a ledger row rather than a silent divergence.

---

## Finding 3. The wide scope was unreachable on a content-less network

`6cd858f`, `pages-studio/src/studio/StudioRoute.tsx` and `useScope.ts`.

**The ruling.** On the owned page, when every narrow count is zero and
any wide count is not, the band states the wide numbers and carries the
scope control, so the only way to the content is never hidden. The
theme's own page is unchanged.

**What that needed.** Three things, because the control has to be able to
act and not just appear:

1. `StudioRoute` computes `strandedWide` from the studio's own counts at
   both depths and passes `actionable={activeTab !== "childstudios" ||
   strandedWide}`. Every other studio keeps round 1's guard exactly.
2. The wide segment on that tab does not pretend to filter a list that
   has no depth to filter by. It navigates to the tab that can answer,
   resolved by Stash's own default-tab rule over the WIDE counts, with
   `history.replace` (a tab change, so it does not fill the back stack).
3. `useScope.requestWide` carries the value across that navigation.
   `#showSubContent` does not exist on the subsidiaries tab, so the
   forward is held and applied when Stash renders the switch on the new
   tab. Bounded at four seconds, and it gives up rather than looping,
   which is the same rule `setWide` follows: no forward, no state change.
   The read-back poll stands aside while a forward is pending, so the two
   cannot race across the navigation.

**Measured** on 458 (73 children, zero own content), 1600 dark:

| | before | after |
|---|---|---|
| `.refract-sr-scope` on `/studios/458` | 0 | **1** |
| segments | none | `This studio / 0 scenes`, `With all 73 sites / 1.1K scenes` |
| `body.refract-sr-has-scope` | false | true |
| band | `[27, 76.8, 1546, 381.3]` | `[27, 76.8, 1546, 298.5]` |

Clicking the wide segment, same run:

| | before the click | after |
|---|---|---|
| path | `/studios/458/childstudios` | `/studios/458/scenes` |
| `#showSubContent` | absent | present and **checked** |
| `data-scope` | `own` | `all` |
| tab strip | five tabs `display: none`, `Subsidiary Studios 73` | `Scenes 1.1K`, `Performers 279`, `Subsidiary Studios 73` visible |
| cards in the pane | 0 | **40** |
| window marker written before the click | - | survived, so the navigation stayed in the router |

Zero errors, no horizontal overflow, and the value was still `all` three
seconds later.

**Not traded for a regression.** 464 lands on `scenes` and has own
content, so on `/studios/464/childstudios` the control is still not drawn
(`scope 0`, `refract-sr-has-scope` false), which is round 1's F2 intact.
756, which has no children, still draws none anywhere.

![458, before and after](shots/cmp-458.png)

---

## Finding 4. The network grid restated the tab that lists the same studios

`6cd858f`, `pages-studio/src/studio/StudioRoute.tsx`.

One guard, the same shape the scope control already takes:
`{activeTab === "childstudios" ? null : <KinGrid studio={studio} />}`.

**Measured**, 1600 dark:

| Page | before `.refract-sr-kin-cell` | after | before band height | after |
|---|---|---|---|---|
| `/studios/458` (opens on that tab) | 12 | **0** | 381.3 | **298.5** |
| `/studios/464/childstudios` | 12 | **0** | 357.5 | **213.8** |
| `/studios/464/scenes` | 12 | 12 | 418.4 | 418.4 |

458 loses 82.8px rather than 464's 143.7 because it gains the scope
control in the same change (finding 3); the grid itself is worth the
same 143.7 on both.

The grid is untouched on every content tab, which is where it is the only
thing on the page that says what is underneath.

---

## Finding 5. The scope printed a number the tab strip abbreviated

`6cd858f`, `pages-studio/src/studio/ScopeControl.tsx`, `format.ts`,
`StudioRoute.tsx`.

`abbreviate()` existed and nothing called it. Wiring it up found two
faults in it that a dead helper cannot have: it printed a lower-case `k`
where Stash prints `K`, and it rounded to a whole number above 100 where
Stash keeps one decimal place at every magnitude (123,456 reads `123.5K`
on Stash's own tabs and would have read `123K` here). It is now
reproduced from `TextUtils.abbreviateCounter` and `Shared/Counter`:
`CountUnits = ["", "K", "M", "B"]`, one fraction digit once a division
has happened, `toLocaleString` for the digits, and the raw grouped number
when the flag is off.

**Measured** on 515 (64 own against 1,655 across 52 sites), 1600 dark:

| | before | after |
|---|---|---|
| wide segment | `With all 52 sites` / `1,655 scenes` | `With all 52 sites` / **`1.7K scenes`** |
| tab strip, wide | `Scenes1.7K`, `Performers93`, `Subsidiary Studios52` | unchanged |
| narrow segment | `This studio` / `64 scenes` | `64 scenes` |

Both counts in the control take the flag, so the sites count and the
scene count speak one vocabulary with the tabs 90px below them. The
forwarding still works: `aria-pressed`, `data-scope` and the tab counts
all moved on the click and moved back.

---

## Finding 6. Two chip recipes in one band

`edb4b1e`, `css/04_filters.css`, `css/08_misc_mid.css`,
`css/10_pills_badges.css`.

Three files, because two of them claimed the chips with `!important` and
the third is where a chip's box belongs:

1. `04_filters`'s detail-pill block excluded only `:not(.refract-tr *)`;
   it now also excludes `:not(.refract-sr-band *)`.
2. `08`'s blanket badge fill was the other `!important` claimant, and the
   tag lane's note beside it says so; same exclusion added.
3. `10_pills_badges`'s recipe and its hover both gained
   `:where(.refract-sr-band) .tag-item`.

**Scoped to the band, not to the page root.** The tag page's branch is
keyed on `#tag-page.refract-tr`, and on a Stash that has the `StudioPage`
patch point the tab panels sit inside `.refract-sr` too, so the page root
would have reached every chip in every list below the band. Measured on
the fixture there are zero `.tag-item` between the two, but a selector
should be the size of its claim.

**Measured** on B's studio 47 (two tags, two aliases), 1600, dark and
light, with the three rules rewritten in place through CSSOM and each
rewrite asserted (7 rules edited, 4,785 selectors walked in the theme's
sheet):

| | alias chip | tag chip before | tag chip after |
|---|---|---|---|
| height | 24 | 26.6 | **24** |
| fill (dark) | `rgba(255,255,255,0.05)` | `rgba(255,255,255,0.08)` | **`rgba(255,255,255,0.05)`** |
| fill (light) | `rgba(0,0,0,0.067)` | `rgba(0,0,0,0.1)` | **`rgba(0,0,0,0.067)`** |
| padding | `0px 10px` | `2.464px 7.84px` | **`0px 10px`** |
| line-height | 16.8px | 15.68px | 11.2px (the recipe's `1`) |
| margin | 0 | 5px | **0** |

One recipe in the band, in both modes. The same run on a performer page
reports every `.tag-item` and every `.badge` identical before and after
the rewrite, which is what the exclusion's shape predicts: it can only
remove matches inside the studio band.

![tag chips against alias chips, before and after](shots/cmp-chips.png)

---

## Finding 7. The description clamped with no way to read the rest

`6e2f4b0`, `pages-studio/src/studio/Readout.tsx`,
`pages-studio/src/styles/studio.css`, `responsive.css`.

`pages-group/src/group/Record.tsx`'s Synopsis disclosure with the class
prefix changed: six lines, `scrollHeight` against `clientHeight` as the
clipped test, a `ResizeObserver` so the answer follows the width, the
question not asked while the text is open (so Less never unmounts its own
control), and `More` / `Less` on a text control rather than a button
dressed as a peer of Edit.

**Measured** on B's studio 47 (589 characters), dark:

| Width | clamp | before scroll/client | before control | after control | after open |
|---|---|---|---|---|---|
| 1600 | 6 | 126 / 126 | none | none (nothing is hidden) | - |
| 968 | 6 | 126 / 126 | none | none | - |
| 807 | 6 | 126 / 126 | none | none | - |
| 600 | 4 | 168 / 84 | **none** | `More` | 84 to **168**, `Less`, back to 84 |
| 390 | 4 | 294 / 84 | **none** | `More` | 84 to **294**, `Less`, back to 84 |

So at 390 ten of fourteen lines were unreachable by any means, and are
now one click away. `aria-expanded` follows, the band grows 529.6 to
739.6 at 390 and returns, no horizontal overflow at any width, zero
errors.

The clamp is at 600 and below, not 820 as the review had it; the rule
lives inside `@media (max-width: 600px)`.

**And it takes the touch floor.** Round 1's F7 put a 44px hit area on the
two text controls in the band and this is a third one, at 26.7 by 16.2 at
390, so it is short in BOTH directions rather than just in height. It
gets a centred pseudo-element of `max(44px, 100%)` by 44. Measured by
walking `elementsFromPoint` out from the control's centre:

| Width | hit height | hit width | beyond top | beyond bottom | beyond left | beyond right |
|---|---|---|---|---|---|---|
| 390 | **44** | **44** | the paragraph | a label | the band | the details row |
| 600 | **44** | **44** | the paragraph | a label | the band | the details row |

Nothing at any edge is another control, so nothing steals a neighbour's
click.

![the description at 390, before and after](shots/cmp-desc-390.png)

---

## Finding 8. Edit returned differently through the two doors

`6cd858f`, `pages-studio/src/studio/useHandBack.ts` (new),
`pages-studio/src/index.tsx`.

`pages-tag/src/tag/useHandBack.ts` taken verbatim: the code is identical
line for line, three prose lines name this page instead of the tag page,
and the Escape helper is left behind because this page has no door that
opens nothing (the group lane took it the same way). `StudioPageOverride`
now calls `useReturnFromEdit(mode !== "view", returnToView)`.

**Measured**, click Edit then Cancel, 1600 dark, zero errors on every
leg:

| Step | B studio 1, before | B studio 1, after | A studio 464 (unchanged) |
|---|---|---|---|
| start | band 1, owned true, 6 tabs, 12 kin cells | same | same |
| after Edit | band 0, owned false, Stash's header shown, 22 inputs | same | band 0, header shown, 19 inputs |
| after Cancel | **band 0, owned false, header still shown** | **band 1, owned true, header absent, 12 kin cells, scope 1** | band 1, owned true |
| 2.5s later | still gone | still back | still back |

So the two doors now answer the same click the same way, which is the
point: the details-panel host gets this for free from its own lifecycle
and the page override had to be told.

---

## Regression sweep

All on A unless marked, switch on, guard on, `pre-onepatch` on.

**Widths and modes**, 464, both modes at six widths:

| Width | band | first visible tab x | content edge | `scrollLeft` | kin cells | nodes | overflow | errors |
|---|---|---|---|---|---|---|---|---|
| 1600 | `[27, 76.8, 1546, 418.4]` | 45.5 | 45.5 | 0 | 12 | 1,190 | no | 0 |
| 1440 | `[27, 76.8, 1386, 418.4]` | 45.5 | 45.5 | 0 | 12 | 1,190 | no | 0 |
| 968 | `[27, 111.8, 914, 472.6]` | 45.5 | 45.5 | 0 | 12 | 1,190 | no | 0 |
| 807 | `[27, 53.8, 753, 509.1]` | 45.5 | 45.5 | 0 | 12 | 1,190 | no | 0 |
| 600 | `[27, 53.8, 546, 553.6]` | 45.5 | 45.5 | 0 | 12 | 1,190 | no | 0 |
| 390 | `[27, 12, 336, 610]` | 45.5 | 45.5 | 0 | 12 | 1,190 | no | 0 |

Identical in dark and light at every step. The band box and the node
count are round 2's own numbers to the decimal, so nothing in this lane
moved the page it was not aiming at, and round 1's tab-strip fix is
still flush at every width.

**Determinism.** Three cold loads of 464 at 1600 dark: one `.refract-sr`,
one host, band `[27, 76.8, 1546, 418.4]`, one plate with one tile, 12 kin
cells, 1,190 nodes, zero errors, every time.

**Switch off.** A 464: owned false, zero `.refract-sr`, zero hosts,
Stash's header `display: block`, two `.detail-item`, 1,144 nodes, first
tab still at 45.5. B 47: owned false, header shown, three detail items,
531 nodes. Both round 2's numbers.

**Sparse and empty**, 1600 dark:

| Studio | plate | tiles | scope | kin | More | band | errors |
|---|---|---|---|---|---|---|---|
| A 49 Lez Poo | 0 | 0 | 0 | 0 | 0 | `[27, 76.8, 1546, 184]` | 0 |
| A 50 SG-Video | 0 | 0 | 0 | 0 | 0 | `[27, 76.8, 1546, 137.4]` | 0 |
| A 347 OnlyFans | 1 | 1 | 0 | 0 | 0 | `[27, 76.8, 1546, 199.6]` | 0 |
| A 1839 lilijunex | 1 | 2 | 0 | 0 | 0 | `[27, 76.8, 1546, 283.7]` | 0 |
| B 30 (empty in every direction) | 1 | 1 | 0 | 0 | 0 | `[27, 76.8, 1546, 199.6]` | 0 |
| B 46 SG-Reels | 0 | 0 | 0 | 0 | 0 | `[27, 76.8, 1546, 137.4]` | 0 |

Round 1's F5 (the empty plate drawn as a hairline) is still closed, and
49's one-line description draws no disclosure because nothing is hidden,
which is the control's own test doing its job.

**Modes**, 464 at 1600 dark, every element in the band:

| | before | after |
|---|---|---|
| elements with a non-zero `transition-duration` | 26 | 26 |
| the same under `prefers-reduced-motion: reduce` | 9 | 9 |
| elements with a `backdrop-filter` | 1 (Auto tag) | **0** |
| `prefers-reduced-transparency: reduce` | mark `filter: none`, opacity 0.12 | unchanged |
| lite (`body.refract-lite`) | mark `display: none`, floor at accent 0.16 | unchanged, and the three buttons keep their composite ground with no blur |

The nine that still transition under reduced motion are Stash's own, and
are the nine the review listed; this lane added no transition and removed
the band's only compositor layer.

---

## What this lane did not do, and why

- **The alias chip's weight across the owned pages.** The review asked
  for it to be settled once rather than per band. This lane owns
  `pages-studio` and settled the pair inside its own band by moving the
  disclosure, which is the half that does not touch another lane's file.
  The cross-page question, now including the disclosure weight the fix
  created, is a ledger row.
- **A `--danger-tint` token.** The Delete recipe's light hover arm added
  two more `rgba(var(--danger-rgb), ...)` literals to a file that had
  two. The token belongs to the foundations lane; the ledger row now
  carries the real count instead of the old one.
- **The theme's zero-count tab rule** (`18_entity_pages.css:115`).
  Finding 3's ruling was explicit that the theme's page is unchanged, so
  the reach is restored from the owned page's side only. With the switch
  off, 458 still reads exactly as it did.
- **Section 8's missing 38.9px** and the other round-1 leftovers the
  review listed under F9 and F10; none of them was in this lane's eight.

## Corrections to the review

Two, both small and both in the review's favour on the finding itself:

- N1 reports the `backdrop-filter` as a dark-mode fault. It is on in
  light too (`blur(14px)` on Auto tag at 1600 light, before), because 08
  sets it on a selector the light arm never contested. Both are fixed.
- N7 says `responsive.css:215` takes the clamp to 4 "below 820". The rule
  is inside `@media (max-width: 600px)`; measured, 807 still clamps to 6
  and 600 clamps to 4.

## What the template got wrong for this page

Nothing new. One thing worth adding for whoever writes the next
competitor scan: in current Chrome every `CSSStyleRule` carries a
`cssRules` list for nested CSS, and an empty `CSSRuleList` is truthy, so
`if (r.cssRules) { recurse; continue; }` skips every ordinary rule and
reports zero matches across a fully readable stylesheet. That is 10.1's
"a probe that returns nothing is broken until proven otherwise" in a new
disguise: the first run of finding 1's scan walked 18 sheets, threw no
error, and found 0 rules out of 10,749.
