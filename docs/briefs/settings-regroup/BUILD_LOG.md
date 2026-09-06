# settings-regroup

The lane that acted on `docs/briefs/review-settings/REVIEW.md`: the R1
regression, the settings shelf the reviewer proposed in section 3 and the
overseer accepted, and S11's focus and names on the switch recipe.

Worktree `C:\Users\ethork\Projects\stash-refract-settings`, branch
`settings-regroup` off `entity-pages` at `c5f86c1`. Probe port 9248,
`PROBE_LANE=settings-regroup`, the write guard on every run, all nine
preview keys pinned to `"0"` by prescript on every run. The deploy
directory was never written to: everything below was measured against the
build the reviewers are measuring, `af8f76128f0d`, with the candidate CSS
injected as a `<style>` appended last in `<head>`.

Server check after the run: `{ configuration { ui } }` holds 53
`refract.*` keys and none of the nine preview keys. Nothing from this lane
reached the server, and the `refract.ownStudioPage = "1"` the review
flagged in S10 is no longer there.

---

## Commits

| hash | what |
|---|---|
| `7c5f9c0` | R1: the performer's details text wraps again |
| `e9397b8` | S11 half one: the focus ring moves to the switch track |
| `d8ca926` | The Previews drawer, the regroup, the copy, and the accessible names |

---

## 1. R1, the performer biography

### The fault

Two rules match `.detail-item.details .detail-item-value` and the wrong
one wins.

| rule | specificity | wins |
|---|---|---|
| `#performer-page .refract-ph .detail-group .detail-item-value` (nowrap, ellipsis, `--fs-md`) | (1,4,1) | yes |
| `.detail-header .detail-item.details .detail-item-value` (pre-wrap, `--fs-body`, 62ch) | (0,5,1) | no |

`7f0f13c` wrote the second one performer-scoped at (1,5,1) and it worked.
`7fbb420` rewrote it as `.detail-header` so it would also reach studios and
tags. It reached them and lost the performer page.

### The fix

The same declaration set now carries both scopes in one selector list, so
no number is written twice and neither surface can lose the other. Adding
selectors rather than narrowing the band's own value rule with `:not()` is
deliberate: the band rule's `display: block; width: 100%; min-width: 0` is
load-bearing (Stash makes this value a wrapping flex row) and the details
rule does not declare it, so it must keep applying.

### Measured, previews off, build `af8f76128f0d`

Before, performer 257 at 1440 dark:

| | value |
|---|---|
| characters | 3,710 |
| `white-space` | nowrap |
| `font-size` | 12.88px |
| `overflow` / `text-overflow` | hidden / ellipsis |
| lines | 1 |
| `clientWidth` / `scrollWidth` | 502 / **22,280** |

After, with the candidate injected:

| cell | chars | white-space | font-size | clientWidth | scrollWidth | lines | chars/line | overflow |
|---|---|---|---|---|---|---|---|---|
| performer 257, 1440 dark | 3,710 | pre-wrap | 14px | 546 | 546 | 51 | 73 | none |
| performer 257, 1440 light | 3,710 | pre-wrap | 14px | 546 | 546 | 51 | 73 | none |
| performer 257, 390 dark | 3,710 | pre-wrap | 14px | 277 | 277 | 100 | 37 | none |
| performer 257, 390 light | 3,710 | pre-wrap | 14px | 277 | 277 | 100 | 37 | none |
| performer 6, 1440 dark | 690 | pre-wrap | 14px | 546 | 546 | 10 | 69 | none |
| performer 6, 390 dark | 690 | pre-wrap | 14px | 277 | 277 | 19 | 36 | none |
| performer 45, 1440 dark | 937 | pre-wrap | 14px | 546 | 546 | 13 | 72 | none |
| performer 45, 1440 light | 937 | pre-wrap | 14px | 546 | 546 | 13 | 72 | none |
| performer 45, 390 dark | 937 | pre-wrap | 14px | 277 | 277 | 25 | 37 | none |

51 lines on 257 and 10 on 6 at 546px are the entity lane's own original
figures, so the fix restores exactly what it measured before `7fbb420`.

The two surfaces that were already correct, checked for a regression:

| cell | field | clientWidth | font | white-space | lines | overflow |
|---|---|---|---|---|---|---|
| studio 49, 1440 dark | details | 546 | 14px | pre-wrap | 2 | none |
| studio 49, 1440 light | details | 546 | 14px | pre-wrap | 2 | none |
| studio 49, 390 dark | details | 187 | 14px | pre-wrap | 4 | none |
| tag 2519, 1440 dark | description | 546 | 14px | pre-wrap | 1 | none |
| tag 2519, 1440 light | description | 546 | 14px | pre-wrap | 1 | none |
| tag 2519, 390 dark | description | 187 | 14px | pre-wrap | 1 | none |

`documentElement.scrollWidth - clientWidth` is 0 and the theme reported
zero errors in every one of the fifteen runs. Line counts come from a
`Range` over the value's contents, counting distinct line-box tops, not
from dividing a height by a line height.

---

## 2. The settings shelf

### The section, after

```
Refract
  Accent colour
  Lite mode
  Scene metadata
  Card customiser                     (drawer, open)
  Mobile dock
  The Suggestion Box                  (drawer, closed)
      Studio banner
      Active-filter chips
      View-mode minimiser
      Hide the player's centre controls
      Group plugins by enabled state
      Custom logo
  Previews                            (drawer, closed)
      PAGES REFRACT DRAWS ITSELF
      Scene page
      Performer page
      Studio page
      Tag page                        (inert, reason at the switch)
      Group page                      (inert, reason at the switch)
      LISTS DRAWN IN ONE PIECE
      Home page rows
      Scene list
      Performer list
      Studio, tag, group, gallery and image lists
  (donations footer)
```

Twenty rows, same as before; nothing was added or dropped. Every `.setting`
id and every settings key is unchanged, so the bundles and the sync list
need no edit.

### The Previews summary

> **Previews**
> Parts of Refract being rebuilt. Each one is off until you turn it on, and
> falls back to what you have now when it meets something it cannot draw.
> None of them changes anything in your library, and editing always uses
> Stash's own forms.

Four guarantees, once. That is what lets nine help texts say only what
changes and when it lands. The nine rows carried 3,437 characters between
them and now carry 2,344, with 235 more said once in the summary. The
longest row falls from 568 characters to 396, the shortest from 263 to
189.

### The copy, row by row

**Pages Refract draws itself**

- **Scene page** - Refract draws the panel beside the player instead of
  restyling Stash's: the tags fold to what fits, the performers collapse to
  a row of faces, and the player itself is untouched. On Stash 0.31, Merge
  opens Stash's own panel first. Takes effect the next time you open a
  scene.
- **Performer page** - Refract draws the performer page instead of
  restyling Stash's. Stash's own details collapse and blurred background
  image stop applying here. Takes effect the next time you open a
  performer.
- **Studio page** - Refract draws the studio page instead of restyling
  Stash's, and the two scene counts come from the page's own data instead
  of a second request. Stash's own details collapse and blurred background
  image stop applying here. Takes effect the next time you open a studio.
- **Tag page** (inert, "No Stash release supports this yet") - Refract
  draws the tag page instead of restyling Stash's: parent tags move above
  the name, and the two counts follow whichever tab is open. No Stash
  release can hand the tag page over yet, so there is nothing for this
  switch to change until one can.
- **Group page** (inert, "Needs a Stash newer than 0.31.1") - Refract draws
  the group page instead of restyling Stash's: the covers become one sleeve
  you can turn over, and the running time, release date and scene count are
  stated once at the top. Stash's own details collapse, its compact variant
  and its blurred background image stop applying here. Your Stash cannot
  hand the group page over yet, so there is nothing for this switch to
  change until it can.

**Lists drawn in one piece**

- **Home page rows** - Draw each row of the home page in one piece instead
  of a card at a time, so a long row scrolls smoothly. Scene and performer
  rows only; every other row stays exactly as it is. Takes effect the next
  time you open the home page.
- **Scene list** - Draw the scene list in one piece instead of a card at a
  time, with one hover preview at a time instead of a video for every card
  on screen. Same toolbar, same filters. Falls back to the list you have
  now on the Classic scene card and in light mode. Takes effect the next
  time a scene list loads.
- **Performer list** - Draw the performer list in one piece instead of a
  card at a time. Same cards, same toolbar, same filters. Falls back to the
  list you have now on a card look it cannot draw yet. Takes effect the
  next time a performer list loads.
- **Studio, tag, group, gallery and image lists** - Draw those five lists
  in one piece instead of a card at a time. Same cards, same toolbar, same
  filters. The count row under each card is drawn but is not clickable yet.
  Takes effect the next time one of those lists loads.

Every implementation word is gone from the labels and the texts: no WebGL,
no canvas, no DOM nodes, no override point, no "Owned", no "(preview)". The
version floors that the shared fallback sentence already covers ("Needs
Stash 0.28 or newer", "a working WebGL context") are gone with them; what a
user can act on is the fallback, not the number.

Two labels outside the drawer: **Hide player center controls** becomes
**Hide the player's centre controls** (6.21's British English, and the same
panel already says "Accent colour" and "Card customiser"), and **Group by
enabled state** becomes **Group plugins by enabled state**, so the label
carries the noun its help text was carrying for it.

### The two inert rows, and how the capability is read

Stash's `PatchComponent` calls `RegisterComponent`, so every patchable name
lands in `PluginApi.components`. The Tags and Groups chunks are lazy, so
the registry answers "no" until they load; `refractReadPagePoints` asks
`PluginApi.utils.loadComponents` to pull those two chunks and then reads
the registry once, memoised for the session, fired only when the settings
panel mounts.

Measured on the live server (Stash v0.31.1), from `/settings?tab=interface`:

| | before the pull | after the pull |
|---|---|---|
| names in `PluginApi.components` | 73 | 135 |
| `PerformerPage` | false | **true** |
| `ScenePage` | false | false |
| `TagPage` | false | **false** |
| `GroupPage` | false | **false** |
| pull time | | **25ms** |

`PerformerPage` turning true is the calibration: the read detects a point
that genuinely exists. `TagPage` and `GroupPage` staying false is the
finding, and it agrees with the source: `git show v0.31.1:...Tag.tsx` and
`...Group.tsx` contain no `PatchComponent` at all. No version table is
involved, so the day a release ships those points the switches come alive
with nothing here to edit.

While the read is still resolving, both rows render inert as well. A switch
that might not be able to act must not invite a click in the meantime, and
on a cold load the drawer is closed, so the settle is not visible.

An inert row: the input carries `disabled`, its change handler is swapped
for one that writes nothing (so neither a track click nor a keyboard space
can reach the key), the heading and help text drop to 0.62 opacity, the
track and knob to 0.45, the label takes `cursor: not-allowed`, and the
reason sits under the switch at `--fs-xs` in `--text-muted`.

### Measured, with the new markup injected over the deployed panel

The candidate CSS and a hand-built copy of the new rows were injected into
the live `#refract-settings-section`, so the bands, the inert row and the
reason note are measured against the real cascade.

| | 1600 dark | 390 dark |
|---|---|---|
| band eyebrow font / weight / tracking / case | 10.08px / 600 / 0.806px / uppercase | same |
| band eyebrow colour | `rgba(255,255,255,0.55)` (`--text-muted`) | same |
| first band `border-top` | 0px | 0px |
| second band `border-top` | 1px | 1px |
| inert row heading opacity | 0.62 | 0.62 |
| live row heading opacity | 1 | 1 |
| reason note font / colour | 10.08px / `rgba(255,255,255,0.55)` | same |
| reason note alignment | right, at x=1108.7 under the switch | left, at x=80.6 with the row |
| inert input `disabled` | true | true |
| `documentElement.scrollWidth - clientWidth` | 0 | 0 |
| rows overflowing | 0 of 20 | 0 of 20 |
| theme errors | 0 | 0 |

10.08px is `--fs-xs` and 0.806px is `--track-eyebrow` (0.08em), so the band
label is the house eyebrow (6.13) and is quieter than the row headings it
introduces at 17.5px / 0.92 alpha, which is P1.

---

## 3. S11, focus and names

### The ring

Bootstrap draws this switch as the label's `::before` (track) and `::after`
(knob) and leaves the real checkbox at `opacity: 0`, `z-index: -1`, 47px
away. `09_buttons.css`'s house ring selects `input:focus-visible`, so it
was painted, correctly, on an invisible element in the wrong place.

Method: `PROBE_KEYBOARD=1` so Chrome has seen a real Tab, focus emulation
on, the studio banner switch focused and scrolled to centre, then the
screenshot's pixels counted against the accent within a tolerance of 24 per
channel. The region is 61 x 44, the track plus 10px on every side.

| | before | after |
|---|---|---|
| `:focus-visible` matches | yes | yes |
| track `::before` outline | `rgba(255,255,255,0.92) none 3px` | `rgb(192,132,252) solid 2px` |
| track `::before` outline-offset | 0px | 2px |
| input's own outline | `rgb(192,132,252) solid 2px` (opacity 0) | unchanged, still invisible |
| **accent pixels, 190 x 74 region** | **0 of 14,060** | **192 of 14,060** |
| accent pixels, 61 x 44 region | 0 of 2,684 | **192 of 2,684** |
| light mode, 61 x 44, against `--accent-ink` `rgb(81,28,129)` | - | **192 of 2,684** |
| 390 dark, 61 x 44 | - | **192 of 2,684** |

0 of 14,060 in the before column is the review's own figure, reproduced.
192 is the perimeter of a 45 x 28 rounded rect at 2px: the ring is a ring,
not a fill.

An `outline` rather than 6.6's box-shadow ring, because the track's own
`box-shadow` carries three bevel layers under `!important` and a ring
cannot share that declaration without restating them. Light mode's
partner sits in `14_light.css` beside 09's, for the reason 09 states: on a
white plate `--accent-bright` reaches 1.39 to 2.51:1 and would fail 3.9's
3:1 non-text floor.

### The names

`accessibleName` is not readable from page script, so the probe was
extended with a CDP pass: `DOM.querySelectorAll` for every
`input.custom-control-input` in the section, then
`Accessibility.getPartialAXTree` per node.

| | before | after |
|---|---|---|
| switches in the section | 16 | 16 |
| accessible name `""` | **16 of 16** | **0 of 16** |
| role reported | checkbox | checkbox |

After, every switch reports its own label text: Lite mode, Studio banner,
Scene metadata, View-mode minimiser, Active-filter chips, and so on. The
harness rows for the new markup reported "Scene page", "Tag page", "Group
page" and "Home page rows", and the two inert ones also reported
`disabled: true` in the tree, which is the second half of what a screen
reader needs.

The name comes from `aria-label` on the input rather than `aria-labelledby`
pointing at the `<h3>`: the row helper writes the label once and spends it
on both, so the two cannot drift, and no id has to be minted for a heading
that already has none. `aria-label` outranks the empty `<label for>` in the
accessible-name algorithm, which the measurement above confirms rather than
assumes.

The Custom logo text field got the same treatment while the helper was
being written. It is the seventeenth control in the section and had the
same empty name.

---

## 4. What is verified, and what waits

Verified on the live instance, against the deployed build with the
candidates injected:

- R1, on three performers, a studio and a tag, at 1440 and 390, in dark and
  light.
- The focus ring, in dark, light and at 390, as counted pixels.
- The accessible names, through the accessibility tree, on sixteen real
  Bootstrap switches.
- The band eyebrow, the inert row and the reason note, measured against the
  real cascade with the new markup injected into the live panel.
- The page-point capability read, on the live server, including the
  `PerformerPage` calibration.

Not verified here, and waiting for the deployed build at reconciliation:

- **The settings section's React render.** Two lanes cannot hold the deploy
  directory at once and a second theme plugin would fight this one, so the
  new tree was checked by `node --check`, `tools/lint/run.sh` (exit 0) and
  reading, not by rendering. What the overseer should confirm on the
  deployed build: twenty `.setting` rows, the two drawers closed on a cold
  load, the Previews drawer's two bands and ten rows in the order above,
  the tag and group switches inert with their notes, every other switch
  still writing its key and flipping, and zero console errors. The row ids
  and the settings keys are unchanged, so a diff of the ids against the
  review's table is the quickest check.
- The `refractReadPagePoints` pull firing from the real panel mount (it was
  exercised as a bare expression on the settings page, not from the
  component's own effect).
- Real hover on the new drawer's summary, which the probe cannot set.
- `prefers-reduced-motion` and `prefers-reduced-transparency` on the
  section.

## 5. Notes for whoever is next

- The R1 rule now names both scopes on purpose. If a later change makes it
  reach a third surface, add the selector; do not narrow the band's value
  rule to get there, because its `display: block` is what stops Stash's
  flex row from clipping the paragraph at the band's edge.
- `refractSettingRow` is the way to add a settings row now. Passing
  `control` overrides the switch for a field of another kind; passing
  `disabled` plus `why` is how a control that cannot act should look.
- The touch target is still 43 x 26 at 390. That is Bootstrap's
  `custom-switch` as Stash ships it, shared with every Stash setting, and
  the review put it in the drift ledger rather than a lane's backlog. It is
  untouched here.
