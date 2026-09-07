# settings-fixes-2

The lane that acted on `docs/briefs/review2-settings/REVIEW.md`: ten findings
N1 to N10 on the Refract section of Settings > Interface, plus the ledger's
`refract.pcHideRating` row.

Worktree `C:\Users\ethork\Projects\stash-refract-settingsfix2`, branch
`settings-fixes-2` off `entity-pages` at `5ceb721`. Probe port 9252,
`PROBE_LANE=settings-fixes-2`, the write guard on every run.

The deploy directory was never written to. `refract.js` there is md5
`90cdcb881054f8005165a8f7aa10bc07`, identical to this tree's base with `\r`
stripped, and every deployed CSS file is identical to the base the same way,
so **"before" is the deployed build measured directly** and "after" is this
worktree served in front of it. Same server, same session, same expression.

Server state, read before the first run and again after the last: 53
`refract.*` keys, `refract.accent` still `purple`, no `own*` or `webgl*` key
and no drawer key at either reading. Nothing this lane did reached the server.

---

## Commits

| hash | what |
|---|---|
| `047363b` | N1, N4, N8: the inert rows keep their help legible, and all sixteen switches line up |
| `dc85f58` | N2, N3, N5, N7, N9, N10 and the ledger key: the drawers remember, the help is named, four strings say what is true |
| this one | the build log, the ledger rows, the shots |

---

## 1. The rig, and the two hours it cost

This lane has no bundle. Its surface is refract.js and the stylesheets, which
are exactly the files the shared deploy directory holds, and that directory
belongs to the overseer. So the candidate had to reach the browser without
being deployed. Two dead ends, written down because both looked like working
rigs while producing numbers about the wrong build:

1. **CDP's `Fetch` domain.** Enable it, pause `/plugin/refract/assets/*`, and
   fulfil from a private directory. It works, until a paused request meets
   `probe.js`'s client-side route and the whole run dies with
   `{"code":-32000,"message":"Inspected target navigated or closed"}` before
   printing anything. Abandoned rather than fought.
2. **A proxy answering `/plugin/refract/assets/refract.js`.** That path exists
   and serves the right bytes and **nothing loads it**. Stash serves a
   plugin's UI files as two concatenations, `/plugin/refract/javascript` and
   `/plugin/refract/css`. A run against that proxy reported "private build"
   from a header while the page ran the deployed one, and the numbers came
   back identical to before. That is the expensive kind of wrong: it reads as
   a fix that did not work.

What shipped is `serveproxy.js`: pass everything through to the authproxy on
:9998, and on those two concatenated endpoints replace each changed file's
**deployed bytes** with this worktree's. The deployed file is a contiguous
substring of the concatenation, so the swap is exact; a match count that is
not 1 fails the request with a 500 rather than serving a bundle that is
quietly half this build. One more trap on the way: Chrome sends
`Accept-Encoding` and curl does not, so the swap passed by hand and failed in
the browser because the substring search was reading gzip. The proxy now asks
upstream for those two endpoints uncompressed.

Every run therefore reports which build it measured, from the response header
rather than from a fingerprint of a directory:

```
built: await fetch('/plugin/refract/javascript', { method: 'HEAD' })
  .then(r => r.headers.get('X-Refract-Private') ? 'private' : 'deployed')
```

Three additions to this lane's probe copy, all rebuilt from the shared
`probe.js` by `build-probe.sh` so a silent revert is impossible (the file WAS
silently reverted to the shared copy once mid-session, and every number after
that would have described the deployed build while claiming otherwise):

- `PROBE_SEQ`, a JSON step list driving a real pointer and real keys through
  `Input.dispatchMouseEvent` and `Input.dispatchKeyEvent`, with a `pseudo`
  option so a click can target a pseudo-element's box. Not optional here:
  Bootstrap's switch label is a zero-width box and the track you see and click
  is painted by `::before` 46.9px to its left, so a click at the label's rect
  centre lands on empty page.
- `PROBE_AX`, reading `Accessibility.getPartialAXTree` per matched node and
  handing the result to the expression as `window.__probeAX`.
- The probe's copy of `pre-guard.js` captures 6,000 characters of each
  swallowed body instead of 160, because the ledger item is a claim about
  what a 54-key write contains.

---

## 2. N1. The inert rows' help fails the contrast floor

**Ruling.** Dim the inert rows' switch, not their help; the help stays at or
above 4.5:1 in both modes, measured from rendered pixels.

**Fix.** One declaration. The rule
`.setting.refract-setting-inert > div:first-child { opacity: 0.62 }` named the
`h3` and the `.sub-heading`; it now names the `h3` only. The switch keeps its
0.45 track and knob and Bootstrap's disabled cursor.

**Measured**, 1440x1000, ground read as the modal pixel of the help's own
rendered box (the panel is translucent, so a property read on the ancestors is
not the ground), ink composited over it at its effective alpha:

| element | mode | ink | alpha before | before | alpha after | after |
|---|---|---|---|---|---|---|
| inert row help | dark | `255,255,255` | 0.341 | **3.10:1** | 0.550 | **5.86:1** |
| inert row help | light | `0,0,0` | 0.403 | **2.86:1** | 0.650 | **6.95:1** |
| live row help (same ground) | dark | `255,255,255` | 0.550 | 5.86:1 | 0.550 | 5.86:1 |
| live row help (same ground) | light | `0,0,0` | 0.650 | 6.95:1 | 0.650 | 6.95:1 |
| inert row heading | dark | `255,255,255` | 0.570 | 6.16:1 | 0.570 | 6.16:1 |
| inert row heading | light | `0,0,0` | 0.546 | 4.70:1 | 0.546 | 4.70:1 |
| reason note | dark | `255,255,255` | 0.550 | 5.79:1 | 0.550 | 5.79:1 |
| reason note | light | `0,0,0` | 0.650 | 6.92:1 | 0.650 | 6.92:1 |

Grounds: `rgb(32,32,32)` dark, `rgb(254,254,254)` light. The review's own
figures were 3.10 and 2.87 for the two failures, reproduced.

The heading stays quietened deliberately: at 0.62 it clears the floor in both
modes (6.16 and 4.70) while reading visibly quieter than the 13.75 and 16.53
of a live row's heading, so the row still says it cannot act. The hierarchy
inside an inert row is now carried by size and weight (17.5px/600 against
11.2px/400) rather than by ink, which is what it should have been carrying.

Shots: `shots/n1-before-dark.png`, `n1-after-dark.png`, `n1-before-light.png`,
`n1-after-light.png`.

---

## 3. N2. The drawers forget

**Ruling.** The Previews and Suggestion Box drawers remember open state the
way the Card customiser does, with device-local keys that are NOT added to
`REFRACT_SYNC_KEYS`.

**Fix.** `refract.suggestionsOpen` and `refract.previewsOpen` beside
`refract.customiserOpen`, read by one `isDrawerOpen(key)` and written by one
`rememberDrawer(key, current, set)`. `open` is CONTROLLED on all three, for the
reason the customiser's own comment gives: this panel re-renders on every
setting change and an uncontrolled `<details>` snaps back to its initial value
each time. The default is the opposite of the customiser's, so a cold load
still shows both drawers shut.

**Measured**, one session, real pointer throughout, dark, 1440:

| step | before | after |
|---|---|---|
| click the Previews summary | Previews open | Previews open |
| turn on Scene page | Previews open | Previews open |
| go to `/performers/6` | section absent | section absent |
| come back | **Previews closed** | **Previews open** |
| `localStorage` | no key | `refract.previewsOpen` = `"1"` |

The write the Scene page switch fired on the way carries 53 keys and neither
drawer key, so the preference stays on the device.

---

## 4. N3. The entity grids row breaks its band

**Ruling.** The help returns to the band's parallel form.

Before: "Draws these five lists in one piece so they scroll smoothly on a big
library. Everything works as before except the hover lists behind a card's
counts, which do not appear yet. Takes effect the next time one of those lists
loads."

After: "Draw those five lists in one piece instead of a card at a time. Same
cards, same toolbar, same filters. The hover lists behind a card's counts do
not appear yet. Takes effect the next time one of those lists loads."

Four consecutive rows now open on the same imperative and the three list rows
carry the same "Same cards, same toolbar, same filters". The blanket
"everything works as before except" is gone; it was a stronger claim than any
other row in the drawer makes. The nine rows carry 2,379 characters between
them, against 2,352 before.

---

## 5. N4 and N8. Sixteen switches, one position per width

**Ruling.** All sixteen switches align the same way at every width, measured
at 1440 / 968 / 807 / 600 / 390. And every rule for this panel matches a live
row, with CSS brace balance on every file touched.

**What was actually happening.** Neither rule that was supposed to place these
switches placed any of them.

- `11_misc_tail.css` right-aligned by a list of six ids. Three of them
  (`plugin-refract-perf-card-hover`, `plugin-refract-perf-card-style`,
  `plugin-refract-flourish`) stopped being `.setting` rows when they moved
  into the customiser, and thirteen rows that do exist, including all nine
  previews, were never in it. The fourteen switches that looked right-aligned
  were right-aligned by an inherited `text-align: right` acting on a
  zero-width `inline-block` label.
- `12_mobile.css`'s `justify-content: flex-start !important` sat on cells
  computing `display: block`, where it decides nothing; on the two cells it
  did reach it lost to the id rule's `!important` at higher specificity.

**Fix.** One rule for every control cell the row helper builds, keyed on the
class the helper mints rather than on a list of ids, and the phone rule on the
same selector so it is the thing that places them. The reason-note cell keeps
only what it adds. The switch takes `padding-left: 3.35rem` at stacked widths:
Refract paints the track at `left: -3.35rem` (08_misc_mid) while Bootstrap
reserves `2.25rem`, so at flex-start the visible track used to hang 1.1rem
outside the panel's text column.

**Measured**, dark, drawers open, track left edge from the label's rect plus
the `::before` box (which is what you see and click):

| width | before, distinct track lefts | after | before, offset from the row's own left | after |
|---|---|---|---|---|
| 1440 | 1127.5, 1154.5 | 1127.5, 1154.5 | right edge, 20.6px gap, all 16 | unchanged, 20.6px, all 16 |
| 968 | 840.5, 867.5 | 840.5, 867.5 | right edge, 20.6px gap, all 16 | unchanged, 20.6px, all 16 |
| 807 | 260.9, 679.5, 706.5 | 249.3, 276.3 | **-0.4 / 418.2 / 472.2** | **15.0, all 16** |
| 600 | 209.2, 472.5, 499.5 | 197.6, 224.6 | **-0.4 / 262.9 / 316.9** | **15.0, all 16** |
| 390 | 65.2, 262.5, 289.5 | 53.6, 80.6 | **-0.4 / 196.9 / 250.9** | **15.0, all 16** |

Two "distinct" values remain at every width because the top-level rows and the
rows inside a drawer are different widths; within each, all sixteen switches
share one position. The offset column is the real answer: one number per
width, sixteen rows, instead of three. 15.0px is the row's own padding, so the
track's left edge is now exactly where the heading's text starts. The 197px
jump the review measured at 390 between the Studio page row and the Tag page
row is 0.

Right-aligning everything instead would also have been consistent, and was
rejected: at stacked widths the accent swatches, the dock grid and the chip
grids all start at the row's left edge, so a right-aligned switch would be the
only control in the panel that did not, and `12_mobile`'s own stated intent is
"controls under their label".

Shots: `shots/n4-before-390.png` and `shots/n4-after-390.png`, the same three
rows in both, dark.

Twenty rows, `documentElement.scrollWidth - clientWidth` = 0, zero rows
overflowing and zero console errors in all ten cells (five widths, both
modes), before and after.

---

## 6. N5. The help is not associated with its input

**Ruling.** `refractSettingRow` wires `aria-describedby` from the switch to
its help; verify in the accessibility tree.

**Fix.** The helper already spends the label twice, on the visible `<h3>` and
on the input's `aria-label`, so they cannot drift. The help is spent the same
way now: ids derived from the row id, which every row has, so nothing is
minted or kept in step by hand. A row with a reason note names both, note
first, because on those rows the note is the sentence a user needs before
touching the control. `o.control` rows (the Custom logo field) get it through
`cloneElement`, so all seventeen controls are covered by one change.

**Measured**, `Accessibility.getPartialAXTree` over all seventeen controls in
the section, 1440 dark, both drawers open:

| | before | after |
|---|---|---|
| controls | 17 | 17 |
| named | 17 | 17 |
| **with a described-by relation** | **0** | **17** |
| reporting `disabled: true` | 2 | 2 |
| Tag page description | `""` | "Your Stash cannot hand this page over yet Refract draws the tag page instead of restyling Stash's: parent tags ..." |
| Group page description | `""` | "Your Stash cannot hand this page over yet Refract draws the group page instead of restyling Stash's: the cover..." |

A screen reader on an inert row heard "Tag page, checkbox, unchecked, dimmed"
and nothing else; it now hears the reason first.

The relation resolves only where the target is rendered: with the Suggestion
Box drawer closed, its five rows report a described-by count of 0 even though
the attribute is on the input, because the help inside a closed `<details>` is
not in the tree. That is correct behaviour and the same thing a screen reader
sees. The 17 of 17 above is with both drawers open.

---

## 7. N6. The touch target, filed

**Ruling.** No change; file the row in the drift ledger the round-1 review
asked for.

The drift ledger proper is DESIGN_SYSTEM section 9, and that file belongs to
the foundations lane, which other lanes treat as read-only. So the row is
written in full under a new "Inherited from Stash" heading in
`docs/briefs/owned-pages/LEDGER.md`, drafted so foundations can paste it
across. Re-measured for the row rather than quoted, by asking
`elementFromPoint` what a finger would actually land on at every pixel around
the control:

| build | width | Studio page | Tag page (inert) | Studio banner |
|---|---|---|---|---|
| before | 1440 | 43 x 25 | 43 x 25 | 43 x 25 |
| before | 390 | 43 x 26 | 42 x 26 | 43 x 25 |
| after | 1440 | 43 x 26 | 43 x 25 | 43 x 25 |
| after | 390 | 42 x 25 | 42 x 25 | 42 x 25 |

42 to 43 by 25 to 26 throughout, the 1px spread being subpixel rounding of a
2.95rem by 1.72rem track; the 44px floor is missed on the short axis at every
reading, and this lane's alignment change moved it by less than a pixel. The
`::before` is what receives the click; the input is
`position: absolute; opacity: 0; z-index: -1` and is never hit. This is
Bootstrap's `custom-switch` as Stash ships it, shared with every Stash setting
on the page.

The review's second suggested row is filed beside it: the Previews drawer's 2
per cent white fill is inert in light mode, which is one instance of section
9's existing "Light fill overrides" row rather than a new defect. The third
suggested row, the drawers disagreeing about remembering, closes with N2 and
is not filed.

---

## 8. N7. A version number the code does not check

**Ruling.** The tag and group rows say what is true: this Stash does not have
the override point yet and it arrives with a later Stash release; no version
number.

| row | before | after |
|---|---|---|
| Tag page, note | "No Stash release supports this yet" | "Your Stash cannot hand this page over yet" |
| Group page, note | "Needs a Stash newer than 0.31.1" | "Your Stash cannot hand this page over yet" |
| Tag page, help tail | "No Stash release can hand the tag page over yet, so there is nothing for this switch to change until one can." | "Your Stash cannot hand the tag page over yet, so there is nothing for this switch to change until a later Stash release adds it." |
| Group page, help tail | "... until it can." | "... until a later Stash release adds it." |

The version claim was the one thing in the panel that could send a user to
upgrade and leave them exactly where they started: `refractReadPagePoints`
reads `PluginApi.components` after pulling the Tags and Groups chunks, which
is a capability read, so a release newer than 0.31.1 without PR 6967 would
still leave both switches inert. Both rows now make the same claim, and it is
one the mechanism actually tests.

---

## 9. N9 and N10. What the Previews summary guarantees

**Rulings.** One sentence in the intro saying keyboard shortcuts on the owned
pages follow Stash's, with the two deliberate divergences named in the build
log rather than the UI. And N10's replacement sentence verbatim.

Before:

> Parts of Refract being rebuilt. Each one is off until you turn it on, and
> falls back to what you have now when it meets something it cannot draw. None
> of them changes anything in your library, and editing always uses Stash's
> own forms.

After:

> Parts of Refract being rebuilt. Each one is off until you turn it on, and
> falls back to what you have now when it meets something it cannot draw. None
> of them changes your settings or your library on its own; the pages keep the
> same rating, favourite and delete controls Stash has. Editing always uses
> Stash's own forms, and so do the keyboard shortcuts.

**The two divergences the last clause is not telling the user about**, from
`docs/briefs/rating-keybinds/BUILD_LOG.md`, measured on that lane's own
fixture at :9996 and not re-measured here:

1. **The page wins its keys back from the lists.** On an owned page `e` means
   edit this entity, so a tab list's own "edit selected" `e` is dead there.
   The lane's log argues that is the right way round for a detail page, and
   this lane agrees: a user pressing `e` on a performer page means the
   performer.
2. **No key fires while a modal is open.** Stash leaves `e`, `d d` and the
   rating sequence live under a Bootstrap modal; only the lightbox pauses
   Mousetrap globally. The owned pages open delete, merge and generate dialogs
   over themselves, and a rating written from behind a confirm dialog is a
   surprise. That lane measured the control firing and ours not.

Both are narrower than the summary sentence, both only bite while a preview is
on, and neither is reachable from the settings panel, which is why they are
named here rather than in a row of copy that would then be the longest thing
in the drawer. If the overseer would rather have them in the UI, the place is
the Previews summary and it costs one more sentence.

---

## 10. The ledger item: `refract.pcHideRating`

**Ruling.** Drop it from `REFRACT_SYNC_KEYS` and from any reader; prove the
write body no longer carries it; update the ledger row.

**What was there.** A `CARD_ELEMS` entry carrying `noop: true`, filtered out
of the chip UI in three places, plus its zone-map entry, plus a rule in
`03_cards.css` hiding `.performer-card .rating-banner`, which a performer card
never renders. Filtered out of the UI is not gone: the key stayed in
`CARD_ELEMS`, `REFRACT_SYNC_KEYS` concatenates every `CARD_ELEMS` key, and
`snapshotRefractSettings` sends the whole object on every settings write.

**Fix.** The entry, the zone, the rule and the migration target are all gone,
and the stale local value is removed at boot beside `refract.hidePerfOCount`
and `refract.showSceneRes`. The comment that stood over the entry stays, as a
comment saying why the key was retired, so the next person does not
reintroduce it.

**Measured**, identical steps on both builds: open Previews, click the Lite
mode track twice with a real pointer, read the last swallowed body in full.

| | before | after |
|---|---|---|
| build | deployed | private |
| swallowed writes | 3 (two settings writes plus the stash-tv one) | 3 |
| `refract.*` keys in the last write | **54** | **53** |
| `refract.pcHideRating` in the body | **yes** | **no** |
| keys only in before | | `["refract.pcHideRating"]` |
| keys only in after | | `[]` |
| `localStorage` value | `"0"` | `null` |
| Lite mode back at its start | yes | yes |
| console errors | 0 | 0 |

One key removed, nothing else moved. The server copy still holds a stale
`refract.pcHideRating: "0"` from before this change; it is never written again
and never read, and the next lane to touch the server config can drop it.

The ledger row is removed rather than corrected, which is that file's own rule
for a closed item.

---

## 11. What was not re-measured, and why

- **`prefers-reduced-motion` and `prefers-reduced-transparency`.** The review
  measured every value on the drawer, its summary, its body, the band and the
  inert track identical to the unemulated run, because there is nothing in
  this panel to strip. Nothing this lane changed adds motion or a shader: the
  changes are one opacity declaration removed, a display/justify-content pair,
  a padding, and markup attributes.
- **Lite mode.** Same argument: no fill, no blur and no animation was added or
  removed on this surface.
- **The eight accent presets.** Every contrast number here is an opacity
  multiplied into a neutral ink over a neutral ground, so it does not move
  with the accent. The purple preset is what this box is set to.
- **The two inert previews' actual pages.** No Stash exists on which those
  override points are present.
- **The `rating-keybinds` divergences.** Reported from that lane's build log,
  as the review did; a dev plugin on the user's Stash is loaded by every other
  lane's probe too.
- **A real touch device.** The 43 x 25 figure is a hit test in a headless
  Chrome at DPR 1.

---

## 12. For the overseer

- **Six lanes' dev plugins are live on this Stash** and load beside the theme
  on every run: `refract-studio-dev`, `aaa-refract-studio-dev-css`,
  `refract-scenefix2-dev`, `refract-zz-ff2-dev`, `refract-perffix2-dev`,
  `refract-gridfix3-dev`. None of their stylesheets matches
  `#refract-settings-section`, so the panel is measurable with them present.
  One is not inert: `refract-studio-dev/dev-seed.js` sets
  `refract.ownStudioPage = "1"` whenever the key is unset, so every browser
  that opens this Stash has the owned studio page on and every settings write
  carries that key. The server is clean (53 keys, no `own*`) only because
  every probe here runs behind the write guard; a real browser would send it.
  This lane pinned the key to `"0"` in a prescript rather than touching
  another lane's plugin. They all want removing at release. Filed in the
  ledger's environment notes.
- **The server's stale `refract.pcHideRating: "0"`** is now unreachable from
  the theme. Dropping it is a one-line `configureUISetting`, and this lane
  does not write to the server.
- **`refract.suggestionsOpen` and `refract.previewsOpen`** are new
  device-local keys. They are deliberately outside `REFRACT_SYNC_KEYS`; if a
  later lane sweeps localStorage keys into the sync list by pattern, these two
  and `refract.customiserOpen` are the exceptions.

## 13. Notes for whoever is next on this panel

- `refractSettingRow` is the way to add a row. It now spends the label and the
  help twice each, and mints `<rowId>-help` and `<rowId>-why` ids, so a row
  needs a `rowId` even where nothing else uses one.
- Do not add ids to a list to place a control. Every `.refract-setting-control`
  is placed by one rule in `11_misc_tail.css` and re-placed by one rule in
  `12_mobile.css`. The id list that used to do it had rotted to half dead
  entries within two releases.
- The switch's visible track is not where its box is. `::before` at
  `left: -3.35rem`, 2.95rem wide, over a label of width 0. Any measurement,
  click or alignment involving this control has to go through the pseudo box,
  and a `getBoundingClientRect` on the label alone will look perfectly
  plausible and be 47px wrong.
- Stash serves plugin assets as two concatenations, `/plugin/<id>/javascript`
  and `/plugin/<id>/css`. `/plugin/<id>/assets/<file>` serves the same bytes
  and nothing loads it. Section 1 has the proxy that exploits this.
