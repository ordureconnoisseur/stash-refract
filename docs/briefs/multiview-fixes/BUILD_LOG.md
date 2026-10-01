# multiview-fixes lane

Fixes for the round-1 review of the Multiview tray
(`docs/briefs/review-multiview/REVIEW.md` on branch `review-multiview`,
c343c88): findings 1, 2, 6, 7, 8, 9 and 10. Findings 3, 4 and 5 wait on the
user's rulings and were left alone; their ledger rows now carry the review's
measurements.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-multiviewfix` |
| Branch | `multiview-fixes` from `entity-pages` at d6ca0ae |
| Probe port | 9234, `PROBE_LANE=mvfix` |
| Rig | `scratchpad\mvfix\rig\`: the review's rig (`rv-mv`: probe.js with `tap`, `tapSel`, `moveSel`, `key`, `PROBE_TOUCH`; the queue fake; the `__mvA()` snapshot), port changed to 9234, plus `reqall.js` (counts every `RefractMvw*` read on XHR, with times), `failscenes.js` (turns every scene read into a failed one), `mkfilters.js` (builds a seed of filter cards from the user's own saved scene filters, c-params encoded the way Stash's `translateJSON` encodes them) |
| Prescript | the shared `pre-all.js`, untouched, then the queue fake, the snapshot helper, the counter and one seed per run (PROBE_EXTRA_PRESCRIPT; nothing appended to the shared file) |
| Before build | the deployed theme through the authproxy :9998 (fingerprint `c395c60d25c5`, which the review found byte-identical to d6ca0ae) |
| After build | this worktree through the multiview-wall lane's `mvproxy.js` on :9274 (every file in `refract.yml`, joined the way Stash joins them). The probe's "build measured" line prints the deploy dir's fingerprint on every run; the after runs were checked to be the worktree by `curl :9274/plugin/refract/javascript` (contains `refractMvwFilterSub`, the deployed copy does not) and by the tray measuring 300 wide |
| Commits | `529771b` code; `6d5dd03` filter titles on two lines, glyph filled; `<this>` log, shots, ledger |

No deploy, no dev plugin, nothing written to Stash. Every multiView write the
runs caused landed on the in-page fake and was swallowed by the guard. After
the runs the server still holds `configuration.plugins.multiView.queue =
["202670","201947"]` (as the review left it) and `configuration.ui.refract`
holds no preview key.

---

## F1. The request storm (fixed)

**Cause.** `findScenes(ids: [...])` fails the whole read when one id is
missing; the catch forgot the pending ids, and `refractMvwRender` asks on
every pass, so each redraw asked again.

**Fix (refract.js, `refractMvwResolve`).**
- Scenes are read one alias per id (`s0: findScene(id: "198488") { ... }`).
  A missing id comes back `null` on its own alias (checked through the proxy:
  `{"s0":{...},"s1":null}`), so one deleted scene no longer costs the others
  their titles, and its row says "Not in the library any more" (absent is
  permanent, 6.22). An alias that errors rather than returning null is
  "Details did not load".
- The reads are gated by the queue's own string: a redraw with the same queue
  asks nothing; a changed queue asks only for ids and filter cards the tray
  has never seen. A failed read is not asked again until the queue changes
  or the tray is opened again (opening resets the gate), so failure settles.
- The entity-name read had the same retry-on-render shape; it is gated the
  same way.

**Measured** (`/scenes?sortby=title`, 1440, seed `["198488","198484","999999991"]`,
tray open, `RefractMvwScenes` requests counted on XHR):

| | open + 1.5 s | open + 11.5 s | closed, reopened + 2 s | rows |
|---|---|---|---|---|
| before | 1,306 | 7,882 | 9,086 | all three "Scene 1984xx / Details did not load" |
| after | 1 | 1 | 1 | "(1) (2).mp4 / 6:56", "(1).mp4 / 2:00", "Scene 999999991 / Not in the library any more" |
| after, every scene read failing (`failscenes.js`) | 1 | 1 | 2 (the reopen is the retry) | all three "Details did not load" |

A five-item wall at 1440 (mixed seed) asks 1 scene read, 2 count reads and 1
name read on open; removing a scene through the tray changes the queue and
asks nothing more (all ids already known); 3 s later still the same four.

Shots: `f1-before-onegone-1440.png`, `f1-after-onegone-1440.png`.

## F2. The filter card in words (fixed)

`refractMvwCritText` is rewritten: the field, the modifier in words, the
value, for every modifier Stash has. Strings: is, is not, contains, does not
contain, matching, not matching, empty, not empty (values in quotes). Numbers:
over, under, not, between X and Y, not between, none, any. Dates: on, not on,
after, before, between. Pick lists: one name, "any of", "all of", "none of",
"not", "exactly", the excluded list as "but not ...", and "with sub-tags" /
"with subfolders" when depth is not 0. Booleans yes or no. Durations as
m:ss, ratings in the user's scale, `is_missing` and `stash_id_endpoint` in
words. An unknown modifier falls back to Stash's own name for it in lower
case rather than to silence. Criteria join with "; " so a list inside one
criterion keeps its commas. British spelling (Organised, Favourite).

**On the "leaked escaping".** There is none. The user's default filter is
`path NOT_MATCHES_REGEX` with the value `(?i)\\(instagram|pornclips)\\`, two
backslashes on each side: `findDefaultFilter(mode: SCENES)` returns that
value, and the regex needs them (it matches a literal `\` path separator on
Windows). The URL carries it JSON-escaped (`\\\\`), JSON.parse after the ( )
swap is Stash's own decode, and the tray shows the value exactly as Stash
stores it. Unescaping it again would show a different regex: with one
backslash, `(?i)\(instagram|pornclips)\` is an unbalanced pattern that
Stash itself rejects (`error parsing regexp: unexpected )`, checked through
the proxy). So the fix for F2 is the missing "not matching", and the value
stays verbatim.

**Measured** (`/scenes`, default filter applied, seed: one scene and six
filter cards built from the user's saved filters, then the default filter
added through the door):

| filter | before | after |
|---|---|---|
| default /scenes | `Path: (?i)\\(instagram\|pornclips)\\` | `Path: not matching "(?i)\\(instagram\|pornclips)\\"` |
| Hidden Gems | `Play count: under 2, Rating: over 4 stars` | `Play count: under 2; Rating: over 4 stars` |
| Recent Arrivals | `Date: over 2025-09-15, Stash id endpoint: any` | `Date: after 2025-09-15; Stash ID: any` |
| Reels | `Duration: under 300, Is missing: stash_id` | `Duration: under 5:00; Missing: Stash ID` |
| Showcase | `Performer count: over 0, Tags: not Asian Trans, Femboy, Fugly Trap` (reads as "not Asian Trans", then two included tags) | `Performer count: over 0; Tags: none of Asian Trans, Femboy, Fugly Trap` |
| def (folders) | `Folder: Z:\Media\pornclips, Z:\Media\instagram` | `Folder: any of Z:\Media\pornclips, Z:\Media\instagram, with subfolders` |
| entity tab + search | `Performer: lilijunex, Search "beach"` | `Performer: lilijunex; Search: "beach"` |

A node check of the same function over 25 criterion shapes (IS_NULL on a
string, a number and a pick list, BETWEEN in stars, INCLUDES_ALL with an
excluded tag at depth -1, orientation, resolution, an unknown modifier) is
in `scratchpad\mvfix\ut.js`.

At 300 wide the description was cut before the part that matters ("Play
count: under 2; Rating: ..." lost the rating), so a filter card's title now
takes two lines and its count line may wrap; a scene row keeps the mock's one
line, because its thumbnail names it.

Shots: `f2-before-filters-1440.png`, `f2-after-filters-added-1440.png`.

## F6. The disabled door says its reason once (fixed)

Pressing a disabled door (filter or "Add this scene" at 16) no longer copies
its reason into the status line: it is already printed under the door and is
the door's `aria-describedby`. The disabled remove keeps the status line,
because its reason is not printed beside it.

Measured, `/scenes?sortby=title`, 1440, the door pressed: before, the
sentence twice (`.refract-mvwall-reason` and `.refract-mvwall-note`); after,
once (reason), note empty. Shot: `f6-f7-before-after-1440.png` (first two
panels).

## F7. The empty state follows the switch and the door (fixed)

The sentence is built from where the user stands: "Press + on any scene to
add it" while Add buttons on cards is on, "Turn on Add buttons on cards, then
press + on any scene" while it is off; it offers "or add this whole list as a
filter card" only when the filter door is open, and "or add this scene with
the button below" on a scene page.

| case | before | after |
|---|---|---|
| picking on, `/scenes?sortby=title` (door disabled), 1440 | "Turn on Add buttons on cards, then press + on any scene, or add this whole list as a filter card." | "Press + on any scene to add it." |
| picking off, `/performers/705/scenes` (door open), 1440 | | "Turn on Add buttons on cards, then press + on any scene, or add this whole list as a filter card." |
| picking on, `/scenes` (default filter, door open), 390 touch | | "Press + on any scene to add it, or add this whole list as a filter card." |
| picking off, scene page 198488, 1440 | | "Turn on Add buttons on cards, then press + on any scene, or add this scene with the button below." |

Shots: `f6-f7-before-after-1440.png` (last two panels),
`f7-after-pickon-390.png`, `f7-after-scenepage-1440.png`.

## F8. Mock fidelity (restored)

- **Scene count in the filter card subtitle.** "2,274 scenes, played at
  random", as the mock has it ("24 scenes, played at random"). The count is
  one `findScenes(filter: { per_page: 0, q }, scene_filter) { count }` per
  distinct filter card, asked once, with the player's own translation of the
  card (multiView-player's `buildSceneFilter` and
  `applySceneFilterCriterion`, copied as `refractMvwSceneFilter` and
  `refractMvwApplyCrit`), so the number is the pool the player draws from,
  including the entity scope of an entity tab and the criteria it skips.
  Each card is asked on its own so a filter Stash rejects costs only its own
  line. Zero says "No scenes match this filter"; while counting, or if the
  count fails, "Played at random". Checked: the default filter's card reads
  136,565, the same number a direct read of that filter returns through the
  proxy. The copy is a ledger row (it drifts if the player's translation
  changes).
- **Tray width 300**, the mock's (`13_plugins.css`; the placement fallback
  in refract.js follows). At 1440 the tray now sits 1128 to 1428.
- **The door's count.** multiView's own "+" said "Add another slot for this
  filter (2 already queued)". The tray counts the same way
  (`countCurrentFilterSlots`: the current filter compared whole with each
  card's) and, when the list is already on the wall, the door says "Add this
  list again" with "1 filter card from this list is already on the wall."
  under it (its `aria-describedby`). The mock's door has no count because the
  mock's list was not on the wall; at 300 the count does not fit inside the
  button, so it takes the reason line's place. Measured: first press, the
  door becomes "Add this list again" with "1 filter card..."; second press,
  "2 filter cards from this list are already on the wall."

## F9. The status line is one stable node (fixed)

The tray now has two children for its whole life: a body (`display:
contents`, redrawn whole when its markup changes) and `<p
class="refract-mvwall-note" role="status" aria-live="polite">`, which is
never rebuilt, only re-worded. CSS `order` keeps it between the switch and
Clear, where it was; it holds no control, so focus order is unchanged.

Measured, 1440: the note node captured at open is the same node after two
door presses and a disabled-remove press (`sameNode: true`; before:
`false`), exactly one `[role=status]` in the tray, and its text changed to
"Remove it in the player, or from a page that shows this scene." on the
press. Not checked with a screen reader. Shot: `f9-after-status-1440.png`.

## F10. The More-sheet row says it opens a sheet (fixed)

The Multiview row's trailing glyph is a panel with its lower part filled (a
sheet raised from the bottom) instead of the route rows' chevron; the
new-tab rows keep their outward arrow, the route rows their chevron. The row
also carries `aria-haspopup="dialog"` (unchanged). Measured at 390 touch
with a five-route dock: row at 19,515, 352 x 48, badge 5, a tap opens the
tray (12,212,366,541), Escape returns focus to the dock. Shot:
`f10-more-row-before-after-390.png` (before above, after below).

## Regression checks (after build)

| run | result |
|---|---|
| keyboard, 1440 | Enter opens with focus on Open the wall; Shift+Tab wraps to Clear; Tab to Open, then the first remove; Escape closes and focus returns to the item (the `display: contents` wrapper does not break the trap) |
| remove a scene on screen, 1440 | one multiView write (swallowed), "2 scenes, 2 filter cards", focus stays on the remove at that index, no new read |
| 1440 light, performer 705 Scenes tab | tray 1031,67,300,529; door "Add this list again" with its count line |
| 968 | tray 517,170,300,545 (hung below the toolbar, as before) |
| 807 touch | sheet 12,346,783,563 |
| 390 touch | sheet 12,212,366,541 |
| every run | zero page errors from Refract, no horizontal overflow, status line above Clear |

Shot: `w-light1440-390-968.png`, `k-after-remove-1440.png`.

## Left open

- F3 (most removes disabled, filter cards never removable), F4 (the dock
  re-spaces by route with an empty wall) and F5 (Refract writes multiView's
  picking preference) wait on the user's rulings; their LEDGER rows now carry
  the review's numbers.
- New ledger rows: the count's copy of the player's filter translation, and
  the failed row's retry being the reopen rather than a control of its own.
- Light-mode contrast of the new copy was not re-sampled from pixels; it
  uses the same `.refract-mvwall-reason` and `.refract-mvwall-rsub` styles the
  multiview-wall lane measured (6.16 / 6.49 and 5.71 / 5.46, dark / light).
- Lite and reduced motion were not re-run; nothing in this lane touches
  motion or material.

## Shots

`shots/`: `f1-before-onegone-1440.png`, `f1-after-onegone-1440.png`,
`f2-before-filters-1440.png`, `f2-after-filters-added-1440.png`,
`f6-before-1440.png`, `f6-after-1440.png`, `f6-f7-before-after-1440.png`,
`f7-before-pickon-1440.png`, `f7-after-pickon-1440.png`,
`f7-after-pickon-390.png`, `f7-after-scenepage-1440.png`,
`f9-after-status-1440.png`, `f10-more-row-before-after-390.png`,
`w-light1440-390-968.png`, `k-after-remove-1440.png`.
