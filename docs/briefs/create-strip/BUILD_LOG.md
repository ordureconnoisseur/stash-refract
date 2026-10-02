# Build log: create page faces strip and preview stat pills (create-strip)

| | |
|---|---|
| Tree | `C:\Users\ethork\Projects\stash-refract-createstrip`, branch `create-strip`, from `entity-pages` at `dddb3c0` plus `c122131` (the phone faces-strip rule) |
| Brief | the author's phone screenshot (390, dark, one StashDB picture chosen): the "+" stranded at the right edge, and "Stat pills too ... Scenes and O count will always be empty because it's a new performer" |
| Touches | `pages-create/` (src and committed dist) and `refract.js`. No theme CSS file changed |
| Rig | probe copy on port 9261 (`PROBE_LANE=create-strip`); the substituting proxy (`subproxy.js`) serving this tree's whole manifest on :9293 and a `git archive dddb3c0` copy on :9294, both over the auth proxy :9998; prescript = the shared `pre-all.js` unedited, then the create lanes' segments (body recorder, `refract.ownCreatePage` seed, state snapshot, interval counter). Per-run pins, guarded the same way: `pre-classic.js` (`refract.perfCardStyle` = classic), `pre-slots.js` (`refract.pcPills` = `weight,tags,age,rating`). Mobile emulation below 600 |
| Writes | none. Every run's swallowed list is the rig's one `ConfigurePlugin` (43 of 43 runs); no performer was saved ("Plorbington" finds 0, the library still counts 1281); the server UI config still reads `pcPills rating,age,o,scenes`, `perfCardStyle refract`, `lightMode 0`, no `ownCreatePage`. No deploy, no push |

Commits: `f99fb05` the stat strip; `4f42c7f` the wrapped strip at 0.85;
the commit carrying this log and the shots. Shots are JPEG in `shots/`;
numbers were read from the probe on the lossless PNGs. The final
measurements below are of `refract.js` sha256 `505363bd5a`, dist
`fe58c2bb5d`, which is what `4f42c7f` holds (the runs' header names the
HEAD at the moment each run started; the files did not change after).
Test data: by-hand "Zqxv Plorbington" with pictures by link from library
performers 946, 786 and 5 (female), and StashDB "Mona Azar" (31 pictures).

## 1. The faces strip (c122131), verified

The phone rule makes the row only as wide as its frames (`flex: 0 1 auto`)
and centres the strip, with the row's bleed margins mirroring its padding
(-16/+16 left, -8/+8 right), so the frames' own edges are what is centred.
Nothing needed fixing. `gap` is the space from the last frame's right edge
(clipped to the row) to the "+"; "centre" is the midpoint from the first
frame's left edge to the "+"'s right edge, against the card's centre.

| width, mode | frames | gap last to "+" | pair centre / card centre | notes |
|---|---|---|---|---|
| 390 dark, light | 0 | n/a | "+" 171 to 219: 195 / 195 | lone "+" centred |
| 390 dark, light | 1 | 8 | 195 / 195 | was 238 before (`before-d390-strip-1`, `before-l390-strip-1`) |
| 390 dark, light | 3 | 8 | 195 / 195 | was 126 before |
| 390 dark, light | 31 | row clipped at 314, "+" 314 to 362 | frames from 28 to "+" at 362: 195 / 195 | row scrolls (1752 in 302), `fade-end`; at its end `fade-start`, last frame 8 from the "+" |
| 600 dark, light | 0 | n/a | 300 / 300 | |
| 600 dark, light | 1 | 8 | 300 / 300 | was 448 before |
| 600 dark, light | 3 | 8 | 300 / 300 | was 336 before |
| 600 dark, light | 31 | as 390 | 300 / 300 | 1752 in 512; "+" 524 to 572, in view |
| 1440 dark | 1 | 10 | 720 / strip centre 720 | identical to `dddb3c0` (row 645, "+" 725) |
| 1440 dark | 31 | as before | 720 | identical to `dddb3c0` |

The chosen frame: picture 1 sits at 28 to 76 inside the row at 390 and
600; picking picture 3 keeps it in view (140 to 188). Picking picture 31
at the row's end, going back to search and picking the same card again
(the kept draft) mounts a fresh strip with picture 31 chosen: the
component scrolls the row to 1450 of 1450 and the frame sits at 258 to 306
inside a row ending at 314, the "+" beside it. The "+" is in view in every
state measured; page overflow 0 everywhere.

Frames: `before-d390-strip-1` / `d390-strip-1`, `before-d390-strip-3` /
`d390-strip-3`, `before-d600-strip-1` / `d600-strip-1`,
`before-d600-strip-3` / `d600-strip-3`, `before-l390-strip-1` /
`l390-strip-1`, `{d,l}{390,600}-strip-{0,1,3,mona,mona-end}`,
`d390-strip-keep-restored`, `before-d1440-strip-1` / `d1440-strip-1`,
`d1440-strip-mona(-end)`.

## 2. The stat pills on the preview

**What was there.** Stash's PerformerCard fed the draft, decorated by the
theme with the list's front strip: the author's slots (default Rating,
Age, O count, Scenes) spread edge to edge. On a new performer three of
the four can only be dashes. `before-d390-pills-B-birth`: Rating -, Age
30, O Count -, Scenes - at 0.85; and since the query-sourced slots (height,
career, measurements, weight) are fetched by performer id, a draft could
not show them even when filled.

**What it does now.**
- The create page passes the draft's record values on its own card
  wrapper, `data-refract-draft-stats` (`parts.tsx` LiveCard, built by
  `model.ts` `statStrip`): `height_cm`, `weight`, `measurements`, and
  `career_length` derived from the two career dates the way Stash's
  resolver does (`models.FormatYearRange`: "2015 -", "- 2022",
  "2015 - 2022"). Values the form would refuse are left out. Age and the
  tag count come from Stash's own card markup, as on the list.
- `refract.js` `initPerformerCards`: a card inside
  `.refract-oc-host [data-refract-draft-stats]` gets its strip from
  `refractBuildDraftStrip` instead of the slot list and the id query.
  Candidates: Age, Height, Career, Stats, Weight, and Tags only when the
  author's slots hold Tags (judged: the tag count is a count of labels,
  like Scenes and Images, not a fact about the performer, so it does not
  join uninvited; when the author asked for it on cards, it shows). Order:
  the author's slot order for any of these, then `FRONT_STATS` order; at
  most `FRONT_PILLS_MAX`; only pills with a value; no strip when none has
  one. Same markup as the list's query pills (`frontPillClass`,
  `frontStatIcon`, label and value spans), so the same component, icons
  and type. The read-out for height, career, measurements and weight is
  now one function shared with the batch fill (`refractFrontRecordValue`).
- The card is redrawn when a value changes (the strip value is in the
  card's key), so the pills follow the form, as the name already did.
- Layout (`create.css`): the back's rule, centred with a 2.6% gap (the
  back's 2.6cqw as a share of the strip), nothing wraps inside a pill.
  Fit (`refractFitDraftStrip`): the back's steps 1, 0.85, 0.7 on one row.
  Departure from the back: where five values still do not fit at 0.7 the
  back would drop trailing pills (measured: all five on the phone's 250px
  card kept three, Stats and Weight gone); here the strip wraps to two
  centred rows at 0.85 (0.7 if two rows need it). Not at 1: two rows at
  full size took 95 of the phone card's 374px; 0.85 is the step the list's
  own four pills take on that card. A first build also showed pills
  wrapping their own text ("34C-24-35" on three lines, pills 36 to 62px
  tall, so the fit never stepped down); `white-space: nowrap` on the pill
  and its spans fixed it.
- Classic (no playing card): the same selection in Classic's own chin
  pills (age as the bare number Classic draws; the other four take the
  Scenes pill's style, icon and value), centred, wrapping to a second
  line. Classic uses the default slot order, as its list does.
- The `create.css` comment that stated "the list's exact strip" now states
  the new rule and why.

**Gate.** Only the preview passes the attribute. Measured: the 10 search
result cards on the same page carry no attribute and keep the list strip
(`Rating -, Age 37, O Count -, Scenes -` on the first); the Settings card
preview (a real PerformerCard) draws `space-between` with Rating, Age, O
Count, Scenes on both trees, 0 chosen strips; the `/performers` grid has
0 chosen strips on both trees.

### Measurements, playing card (the author's look)

Stages: A name only; B birthdate 1996-03-14; C plus height 168 and
measurements 34C-24-35; D plus career start 2015 and weight 55. Pill
x-positions, widths and the strip box are identical in dark and light at
every width (geometry does not depend on the mode).

| width | stage | strip | scale | pills (width px) | gaps | centre pills / card |
|---|---|---|---|---|---|---|
| 1440 (card 340) | A | none | | | | |
| | B | 1 row | 1 | Age 30 (62.5) | | 492 / 492 |
| | C | 1 row | 1 | Age 30 (62.5), Height 168 cm (94.3), Stats 34C-24-35 (128.2) | 8.4, 8.4 | 492 / 492 |
| | D | 2 rows, 83.1 tall | 0.85 | Age, Height, Career 11 yrs / Stats, Weight 55 kg (53.7, 80.8, 70.2 / 109.6, 72.1) | 8.4 | 492 / 492, both rows |
| 600 (card 250) | A | none | | | | |
| | B | 1 row | 1 | Age 30 (62.5) | | 300 / 300 |
| | C | 1 row | 0.7 | Age, Height, Stats (45, 67.3, 91.1) | 6, 6 | 300 / 300 |
| | D | 2 rows, 83.1 tall | 0.85 | as 1440 D | 6 | 300 / 300 |
| 390 (card 250) | A | none | | | | |
| | B | 1 row | 1 | Age 30 (62.5) | | 195 / 195 |
| | C | 1 row | 0.7 | as 600 C | 6, 6 | 195 / 195 |
| | D | 2 rows | 0.85 | as 1440 D; row 2 from 101.1 to 288.9 | 6 | 195 / 195 |

Every stage: 0 empty (dash) pills, overflow 0, page overflow 0. Before
(`dddb3c0`) at 390 and 1440, every stage B to D drew the same four slots,
three of them dashes, and C and D showed none of the new values.

Order and Tags, slots pinned to `weight,tags,age,rating`, by hand with
birthdate, height 168, weight 55 and Stash's tag picker adding "Brunette":
1440 `Weight 55 kg, Tags 1, Age 30, Height 168 cm` at 1 (gaps 8.4,
centred on 492); 390 the same four at 0.7 on one row (gaps 6, centred on
195). Rating, though slotted, is left out.

StashDB "Mona Azar" (the author's case, default slots): Age 37, Height
163 cm, Career 6 yrs, Stats 34DD-29-41, two rows at 0.85 on the phone card
(`d390-strip-mona`, `l600-strip-mona-end`).

### Measurements, Classic

| width | stage | strip | pills |
|---|---|---|---|
| 1440 | A | none | |
| | B, C, D | 1 line, 16 tall, centred on 492 | B "30"; C "30", "168 cm", "34C-24-35"; D all five, gaps 10.5 |
| 390 dark, light | B, C | 1 line, centred on 195 | as 1440 |
| | D | 2 lines, 29.5 tall | "30 168 cm 11 yrs 34C-24-35" / "55 kg", centred |

Frames: `{d,l}{390,600,1440}-pills-{A-empty,B-birth,C-three,D-all}`,
`before-d{390,1440}-pills-{A..D}` (the before pair for every stage),
`classic-{d390,l390,d1440}-pills-{A..D}`, `d{390,1440}-pills-slots-tags`.

## Checks

- `node --check refract.js` and `bash tools/lint/run.sh` exit 0.
- `create.css` braces 310 / 310, the built `refract-create.css` 310 / 310.
- `npm run build` in `pages-create` (tsc and vite) clean; the committed
  dist is that build (`git diff --ignore-cr-at-eol --quiet` after
  rebuilding).
- No em dashes or emojis added; no Claude attribution in
  `git log dddb3c0..create-strip`.
- No React node moved or re-parented and no React text rewritten: the
  strip is the theme's own injected row, rebuilt by the theme; the page
  only adds an attribute to its own wrapper.

## Notes

- The two substituting proxies were stopped by the session's background
  time limit after the last run; nothing else was left running.
- Stash's search-result cards on this page still draw the list strip
  (with its dashes). The brief scoped the change to the preview, and the
  gate keeps it there; giving the results the same rule is one prop on
  `Stage.tsx`'s `LiveCard` if the author wants it.
