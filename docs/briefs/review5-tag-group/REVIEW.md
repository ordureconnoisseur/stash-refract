# Owned tag and group pages: review round 5, the release gate

Reviewed by the `review5-tag-group` lane, 2026-09-12, against the deployed
1.25.0 candidate at tree `e95e56f`, with every owned switch ON BY DEFAULT.
Nothing in this repo changed except this file; nothing was deployed; nothing
was written to any database.

## Rig

| Fact | Value |
|---|---|
| Build measured | tree `e95e56f`. `refract.js` fingerprints **`1dfcb951511c`** with `\r` stripped. Thirty-three files (`refract.js`, `refract.yml`, every `css/*.css`, both bundles' `dist`) were compared repo against the theme's deploy dir with `\r` stripped on both sides: **33 matched, 0 mismatched**. Nine of them were then compared deploy against BOTH fixtures' own `config/plugins/refract/`: all three copies agree on every one. `DEPLOYED_FROM.txt` ends "FULL TREE e95e56f entity-pages (overseer, v1.25.0 candidate, inventory complete, defaults on) 2026-09-12 10:33", and `entity-pages` is at `e95e56f`, so the code under review is the deployed code with nothing in front of it. |
| Tag surface | the tag fixture on :9994 (the throwaway develop build), tags 3, 41, 43 and 44 |
| Group surface | the group fixture on :9995 (the throwaway develop build), groups 1, 2 and 3 |
| Stand-down instance | the user's own Stash (0.31.1) on :9998 behind the auth proxy, read only |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` on port 9246, `PROBE_LANE=review5-tag-group`, 9223 changed to 9246 and nothing else, plus a copy of `tools/measure/entity/` because `stamped.sh` reads `pre-light.js` from beside itself. No private harness was written. `PROBE_RESIZE`, `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_ACTIONS` and `PROBE_AX_SEL` all came from the shared file. |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, in that order, and **no seed at all** on the primary runs, because the switches default on and the stranger's first load is the case under test. `pre-ownTagPage-off` / `pre-ownGroupPage-off` seeded the theme comparison and `-on` proved an explicit `"1"` behaves like unset. Three runs appended `pre-lite.js`, and some appended two of this lane's own pinned files, neither carrying state: a `Storage.prototype.getItem` shim that forces the settings drawer open, and a `focusin` plus `keydown` recorder. |
| Guard | the fixtures run no stash-tv, so a clean run reports **`swallowed: 0`** there rather than 1. The only swallowed op this lane produced on either fixture is one `TagUpdate` from a real click on the favourite, which is the guard working. On :9998 every load reports `swallowed: 1` and it is stash-tv's `ConfigurePlugin`, named in full in the body. |
| Afterwards | section 6. |

**One rig note, and it cost a run and nearly a finding.** `clickSel` resolves an
element's own centre and does not scroll. On `/tags/3` at 1600 the edit form's
Cancel button resolves to y 1004 on a 1000-tall viewport, the click lands on
whatever is at that coordinate, and the step reports success: the run then
reads "the owned band never came back", three cycles in a row, which is
indistinguishable from a broken hand-back. It is the trap round 4 wrote down,
and it is worth writing down twice. Every action run below scrolls its target
into view first; the corrected edit run is in section 4.

---

## 1. Verdict

Both switches are safe to ship as the default: with no key set at all, a
stranger's first load mounts the owned tag page and the owned group page on the
develop build with zero `console.error` calls, zero window errors, zero
orphaned nodes, zero writes and zero horizontal overflow at every width and in
every mode measured, and on the user's own 0.31.1 both stand down silently to the
theme's own pages with one explanatory console line each and two settings rows
that read checked, disabled and "Your Stash cannot hand this page over yet".
On the question this round is the gate for, the answer is yes with one
exception: at four width-and-mode combinations on two entities, **zero links
the theme's page draws are missing from the owned page**, the tab rail behaves
identically on both pages at the same scope, every round-3 and round-4 finding
is closed by this lane's own numbers, and the group page now defaults to the
scope that has the content in it, which is a page where 1.24 gives a blank
pane. The exception, and what would embarrass the author first, is the rating
stars on the group band at phone widths: each is **17.5 by 44** where the same
five stars on the 1.24 page are **44 by 44**, so the one control on that band
that writes to the database is two and a half times harder to hit than the
control it replaces, and the reason recorded for leaving it that way is
disproved by the figure recorded beside it.

---

## 2. Re-verification

### 2.1 The five findings round 4 raised and `taggroup-fixes-4` closed

By the review's and the build log's own steps and numbers. My own figure is
beside each.

| # | Finding | Status | My measurement |
|---|---|---|---|
| F1 | From 601 to 1200 the group cover's flip sits 176 to 495px below the cover it flips | **Closed** | Cover-bottom to flip-top on `/groups/1`, twelve widths, unset key: **7.0px at 1600, 1440, 1200, 968, 900, 807, 700, 640, 601, 600, 500 and 390**, against the review's 7.0 / 7.0 / 176.3 / 176.3 / 203.7 / 352.9 / 482.6 / 495.4 / 495.4 / 7.0 / 7.0 / 7.0. The mount computes `max-height: max-content` at every one. **The picture did not pay for it**, which is the half the review predicted would go wrong: 224.6 x 337.0 at 1600 and 1440, 200 x 300 at 1200, 968, 900, 600, 500 and 390, 168 x 252 at 807, 700, 640 and 601, and the ratio reads 1.500 against a natural 500 x 750. The band's own height matches the build log at every width the two runs share: 403.0, 403.0, 537.4, 537.4, 564.8, 686.0, 815.7, 828.5, 828.5, 1034.9 and 1177.4, with 1164.6 at the 500 the build log did not measure. The flip's hit test down its centre line is **24 of 24 rows above 820 and 44 of 44 below**, with its label's own centre returning its own span at every width. Zero errors and zero overflow in all twelve. |
| F1b | The flip's accessible name said "Back" | **Closed** | Chrome's accessibility tree: role `button`, name **"Show back cover"**, description **empty**, `title` **null**, `aria-pressed` false. Two real clicks round-trip all four: name "Show front cover", visible label Front, face `alt` "Back cover", `aria-pressed` true, and every value returns. |
| F2 | Four owned controls under the 44px touch floor | **Closed** | `elementFromPoint` walks out from each control's own ink centre, after scrolling it into view, at 390, 600 and 807 in **both modes**, six combinations each. `.refract-gr-link` "Meridian Pictures" 113.1 x 17.0 box, band **45**; "Corin Valdes" 82.4 x 17.0, band **45**; "The Meridian Collection" 155.3 x 17.0, band **45**; `.refract-tr-sid-pill` 73.1 x 20.0, band **46** at 390 and 600 in both modes. Same numbers in all six. Every box is unchanged. |
| F3 | One action row, two ellipses | **Closed** | `Auto tag…` ends in code point **8230** and `Merge…` ends in **8230**. The tag band holds **0** ASCII `...`, **2** U+2026 and **0** em dashes; the group band holds 0 of all three. |
| F4 | The scope control was two toggles in an unlabelled div | **Closed** | The container reports role **`group`** and accessible name **"Which tags to include"** from Chrome's tree. Both segments keep `tabIndex` 0 and `aria-pressed`. With focus placed by a real click on the first segment, `ArrowRight, ArrowRight, ArrowLeft` moves focus own to all to own (wrapping) to all (wrapping) in the `focusin` log, and `aria-pressed` reads `["true","false"]` at the end, exactly as the click left it: the arrows move, they do not choose. |
| F5 | A confirmation opened on the irreversible half | **Closed** | Twelve runs, real pointer to open and real keys after. Tag Delete, Tag Auto tag and Group Delete all open with `document.activeElement` on **`Cancel`**. Enter alone: modal count 0, **zero swallowed mutations**, focus back on the page's own Delete / `Auto tag…` button. Tab then Enter: modal count **1**, **zero mutations**, focus on `body`. Escape: modal count **1**, zero mutations, focus still on Cancel, which is Stash's `AlertModal` and the existing ledger row. Merge is unchanged and correctly not wired: its footer reads `['ml-2.btn.btn-secondary "Cancel"', 'ml-2.btn.btn-primary "Merge"']` and focus lands on the modal div. Every dialog draws at 500 wide on `rgba(11, 11, 11, 0.94)` at 16px radius, which is 6.14. |

### 2.2 Round-3 findings, re-verified rather than spot-checked

| # | Finding | Status | My measurement |
|---|---|---|---|
| R1 | At 600 and below the group flip is 75 per cent buried | **Closed** | 44 of 44 rows at 390, 600 and 601; label "Back" hit-tests to its own span at all three. |
| R2 | Group scene card titles truncate | **Closed** | Every title node on `/groups/1` with the default card style: **0 of 36 truncate at 390** and **0 of 36 at 807** on the owned page, `scrollWidth - clientWidth` on each. The theme's own page at 390 reads **0 of 36** as well, which is the parity the fix lane claimed. The tightest title box is 134.5 at 390 and 135.4 at 807. |
| R3 | The Custom Fields disclosure is the loudest string in the tag band | **Closed on the ink, the hierarchy point remains a documented ruling** | `.collapse-button` computes **14px / 600** in `rgba(255, 255, 255, 0.92)` dark and `rgba(0, 0, 0, 0.88)` light, which is the theme's ink. From rendered pixels it is far above its floor. It is still the largest and boldest string in the lower half of the band, above five eyebrows at 10.08 and 46 chips at 11.2, and that is Stash's control at Stash's size, carried to the ledger rather than re-opened. |
| R4 | The Stash ID is only a tooltip and a link target | **Closed** | Exactly **one** UUID text node in the band, in `.refract-tr-sid-value`, reading `f0b1a2c3-4d5e-6f70-8192-a3b4c5d6e7f8`, at **11.2px / 500** in `rgba(255,255,255,0.55)` dark and `rgba(0,0,0,0.65)` light with `word-break: break-all`. The pill's `title` is **null** and its `href` is `https://stashdb.org/tags/<uuid>`. No horizontal overflow at 390 in either mode. |
| R5 | One of the flip's two hover properties is inert | **Closed in both modes** | Real pointer move to the flip's own centre at 1600. Dark: background `rgba(249,115,22,0.12)` at rest to **`rgba(249,115,22,0.22)`** hovered, rim 0.28 at both. Light: background `rgba(234,88,12,0.12)` to **`rgba(234,88,12,0.22)`**, rim **0.28 at rest and 0.28 hovered**, where the round-3 fix lane measured 0.18. `:hover` matched in both hovered runs and did not in either resting one. |
| R6 | Two size and weight pairs outside the census | **Closed** | The band's own elements carrying their own text, Stash's Custom Fields excluded. Tag, **7 pairs** at 1600 (`11.20/500 x47, 28.00/600 x1, 17.50/600 x2, 14.00/400 x1, 12.25/600 x1, 12.25/400 x3, 10.08/600 x6`) and **7 at 390** (the 11.20/500 count goes to 50, everything else identical). Group, **7 pairs** at 1600 (`21.00/600 x4, 14.00/400 x7, 11.20/500 x7, 12.25/600 x1, 12.25/400 x1, 10.08/600 x9, 28.00/600 x1`) and **7 at 390**. No 14.00/700 anywhere. Every size is a scale token: the two sheets between them declare `--fs-body` x8, `--fs-xs` x4, `--fs-sm` x4, `--fs-xl` x2, `--fs-base` x2, `--fs-2xl` x2, `--fs-lg` x1 and no literal. |
| R7 | The two bands answer reduced transparency with two numbers | **Closed** | `prefers-reduced-transparency: reduce`, both modes, both pages: blur layer `filter: none`, `opacity: 0.35`, four readings out of four. |
| R8 | The lineage step glyph looks like a control | **Closed, with one observation** | At 3x the mark reads as a hairline elbow at the end of the chip run, in the same weight as the divider inside Stash's own chip beside it, and carries no chevron silhouette. The observation, which is not a re-opening: it sits about 20px clear of the last chip with nothing under it, so at 1600 it reads more as the end of a run than as a turn toward a title that starts 210px to its left. |

### 2.3 The rail ruling, at both scopes, and against the theme's own page

Links in the DOM against links whose computed `display` is not `none`, on
`.nav-tabs a.nav-link`, unset key, 1600 dark, with the same reading taken on
the theme's page for the same entity. Every tab link computes
`border-radius: 12px`, which is `--radius-sm`, so 6.23 holds.

| Entity | Owned | Theme | The rail |
|---|---|---|---|
| tag 41 | **7 of 7** | **7 of 7** | nothing badged, so every destination stays |
| tag 43 | **1 of 7** | **1 of 7** | `+Scenes7` and six hidden, on both pages |
| tag 44 | **7 of 7** | **7 of 7** | nothing badged |
| tag 3, wide scope | **2 of 7** | **2 of 7** | `+Scenes20`, `+Performers6`, on both pages |
| tag 3, "This tag" | **7 of 7** | **7 of 7** | every count 0, so nothing is badged and all seven stay |
| group 1 | **2 of 3** | **2 of 3** | `+Scenes18`, `+Performers8`, Sub-Groups hidden |
| group 2 | **3 of 3** | **3 of 3** | nothing badged |
| group 3 | **1 of 3** | **1 of 3** | `+Sub-Groups6`, and the route lands on `/groups/3/subgroups` |

**Seven of the eight agree on a first reading; the eighth is the scope, not the
rail.** On a cold load the theme's page opens tag 3 at "This tag" (7 of 7, and
an empty pane) and the owned page opens it at "With all 34 sub-tags" (2 of 7,
and 20 scenes). A real click on the theme's own scope control takes its rail to
`+Scenes20, -Images, -Galleries, -Groups, -Markers, +Performers6, -Studios`,
which is the owned page's reading to the character. So the hiding rule is
`18_entity_pages`' and behaves identically on both; the difference a stranger
sees is the DEFAULT, and it is the owned page's improvement: `TagRoute.tsx`
opens wide when a tag has nothing of its own and something underneath, which is
the shape a taxonomy parent has, and it is the difference between landing on 20
scenes and landing on a blank pane.

The live round trip reproduces in both directions on `/tags/3`: a real click on
"This tag" takes `data-scope` from `all` to `own`, the rail from 2 visible to
**7**, and the pane from 20 cards to 0; a real click on "With all 34 sub-tags"
takes all three back. Scenes is reachable at both scopes. Tag 43 carries one
`data-refract-other-scope` marker, which is harmless on a tag with no sub-tags
because the badged tab is the one shown anyway.

### 2.4 The open ledger

Every row naming these two surfaces is still true. "Tag and group pages:
nothing open that belongs to these two surfaces alone after taggroup-fixes-4"
holds: I found nothing this round that belongs to one of these two pages and
to nothing else. The inherited rows re-confirmed here: Stash's
`.collapse-button` still reports `aria-expanded: null`; Stash's tag chips still
carry the divider inside their accessible name; Escape still does not dismiss
an `AlertModal`. Section 6 adds two rows and amends none.

---

## 3. New findings

Three, and the ranking puts consequence first where frequency and consequence
disagree: N3 is seen on more page loads than N1 is acted on, but N1 is the only
one of the three with a consequence and the only measured regression against
the page it replaces.

### N1. The owned group page's rating stars are 17.5px wide where the 1.24 page gives them 44, on the one control in the band that writes a value

**Steps.** `/groups/1`, 390 x 844 or 600 x 900, dark or light, no key set. Try
to set a rating with a thumb. Then set `refract.ownGroupPage` to `"0"` and do
the same on the theme's page.

**What happened.** Each star and the control as a whole, measured with
`getBoundingClientRect` and with an `elementFromPoint` walk along the row's
own centre line:

| | Star box | Star hit band, vertical / horizontal | The whole control | Continuous hit along the row |
|---|---|---|---|---|
| Owned page, 390 | **17.5 x 44** | 45 / **18 to 19** | **146.9 x 44** | 91px |
| Theme's page, 390 | **44 x 44** | 45 / **45** | **247.8 x 44** | 224px |
| Owned page, 600 | **17.5 x 44** | 45 / 18 to 19 | 146.9 x 44 | 91px |

The gaps between adjacent stars are 1px on both pages, and neither row has any
dead space along its centre line, so this is not a hit-testing fault: it is the
button's own width. A thumb aiming at the fourth star on the owned page has
17.5px of it; on the 1.24 page it has 44.

**The reason given, and why it does not survive the comparison.**
`pages-group/src/styles/responsive.css` carries the ruling in full: "HEIGHT
ONLY ... five adjacent stars cannot each be 44 wide without either overlapping,
so a tap sets the wrong score, or making the control 220px on a 390px screen."
Adjacent flex items with a 1px gap do not overlap at any width, and the second
half is disproved by the page the rule is being compared against, in the rule's
own comment: it records the theme's control as **247.8 by 44** and the owned
one as 146.9. The theme's 247.8 control is drawn at 390 starting at x 71.1 and
ending at 318.9, well inside the viewport, and the owned band's own content box
at 390 measures **301** wide, so the same control would fit there with 53px to
spare. The 1.24 page has been drawing a 220px five-star control on a
390px screen for as long as `08_misc_mid.css:8884` has existed, where
`.detail-header:has(.group-head) .btn` takes **`min-height: 44px !important;
min-width: 44px !important`** - both axes, which is what the owned sheet's own
neighbouring block does four rules earlier for the action row, the flip and the
name icons.

**What should happen.** The same floor on both axes, the way the block above it
already writes it, so the owned page is at least level with the page it
replaces on the only control in the band that writes to the database.

**Rule.** 6.11 and 10.3's touch floor, on both axes. P6, in the form the gate
asks about: this is the one measurement on either page where the owned surface
is materially worse than the 1.24 surface it replaces.

**Fix.** Build, one declaration (`min-width: 44px` on the rule that already
sets `min-height`), then re-measure the band height at 390: the stars are
already 44 tall, so widening them should move nothing vertically, and the
control grows from 146.9 to about 220 inside a 336px box.

**The same ruling is in `pages-studio/src/styles/responsive.css`** with the same
sentence, so whatever is decided here should be decided for both pages at once.

### N2. Every resize of the owned tag page raises two window error events; the theme's page raises none

**Steps.** `/tags/3`, `PROBE_RESIZE="390x844,1600x1000"` or the reverse, no key
set. Read `window.onerror`.

**What happened.** Both directions, every run: **two**
`ResizeObserver loop completed with undelivered notifications` events arrive as
window `error` events. A direct load at either size produces **zero**. The same
resize on the theme's own page for the same tag, with `refract.ownTagPage` set
to `"0"`, also produces **zero window errors and zero `console.error` calls**,
which is what attributes them: they are the owned page's own observers, not the
harness and not Stash. `ChipRun` and `Description` each run a `ResizeObserver`
whose callback calls `setState`, which resizes the observed element, which is
the loop Chrome is reporting.

**What it costs.** Nothing visible: the band measures identically after the
resize in both directions, at 515.8 and 800.4, with the same node counts as a
direct load. What it costs is the signal. This is the only output either owned
page produces on any route that is not Apollo's complaint about the write
guard, so an error-reporting plugin, a `window.onerror` handler or a user with
the console open sees "error, error" on a routine orientation change, and the
next real error is one line further down a log that now has noise in it. Round
4 recorded the same two lines and read them as the harness's own; the
switch-off comparison says otherwise.

**What should happen.** A resize produces no error. The usual cure is to defer
the `setState` out of the observation, `requestAnimationFrame` around the
measure, and only set when the value actually changes.

**Rule.** 10.3's "anything that throws is a finding", and P9: the theme-page
comparison is the measurement that turns "probably the harness" into "the
page's own".

**Fix.** Build, in `ChipRun.tsx` and `Record.tsx`'s `Description`. The group
page's synopsis observer is the same shape and produces **zero** on both of its
own resizes, so whatever the tag page is doing differently is where to look:
the difference is that the tag band runs three of these observers at once (two
chip runs and the description) against the group band's one.

### N3. At 390 the group's own name is the one element of the centred identity stack that is not centred

**Steps.** `/groups/1` at 390 x 844, no key set. Look at the head.

**What happened.** The band is 336 wide at 390 with a 301px content box. Each
element's left offset minus its right offset, against the band:

| Element | Box | `text-align` | Off the band's axis |
|---|---|---|---|
| `.refract-gr-name` | 238.1 x 58.8 | **left** | **-62.9px** |
| `.refract-gr-title` (the flex row holding it) | 301 x 58.8 | left, `justify-content: center` | 0 |
| `.refract-gr-alias` | 301 x 18.2 | center | 0 |
| `.refract-gr-action-row` | 301 x 44 | `justify-content: center` | 0 |
| `.refract-gr-standing` | 301 x 39.6 | `justify-content: center` | 0 |

The title ROW is centred, and on a one-line name that is enough. On a name
that wraps, the name's own box is 238.1 wide inside the 301px row and its text
is left-aligned inside it, so the two lines start 62.9px left of the axis the
four blocks under them share. "The Ashgrove Sequence" is a 21-character name;
anything that long wraps at 390. Compare the same head at 1600, where the row
does not centre at all and the name is correctly flush left.

**Rule.** 3.6 and the sheet's own stated intent: "The identity centres ...
Centred, the stack has one axis." 10.3's "the computed style matches the
intent, not just that the rule shipped".

**Fix.** Build, small. `text-align: center` on the name, or centring the title
row's text rather than its flex items.

---

## 4. What passed, so a fix lane need not re-verify it

- **The stranger's first load, no key set.** `pre-clear.js` removes every
  `own*Page` and `webgl*` key before the page's first script, so each of these
  is genuinely the unset case. `/tags/3` at 1600 dark: `refract-owned-tag` on
  the body, **48** own nodes, **0** orphans, 815 document nodes, band
  `[27, 76.8, 1546, 515.8]`, 7 type pairs, no horizontal overflow, **zero**
  window errors and **zero** `console.error` calls, and the console line
  `[refract-tag] owns /tags/3`. `/groups/1`: `refract-owned-group`, **53** own
  nodes, 0 orphans, 1929 document nodes, band `[27, 76.8, 1546, 403.0]`, 7
  pairs, zero errors, `[refract-group] owns /groups/1`. No `refract.*` own or
  webgl key exists in `localStorage` at the end of either run.
- **An explicit `"1"` behaves exactly like unset.** Tag: band 515.8, 48 own
  nodes, 815 document nodes, 7 pairs, owned body class, zero errors. Group:
  403.0, 53, 1929, 7 pairs, owned, zero errors. Identical to the unset runs to
  the tenth of a pixel.
- **Determinism.** Three cold loads of each: tag `[27, 76.8, 1546, 515.8]`, 48
  own nodes, 0 orphans, 815 document nodes, zero overflow, zero errors, every
  time; group `[27, 76.8, 1546, 403.0]`, 53, 0, 1929, likewise.
- **`PROBE_RESIZE` in both directions on both pages**, against a direct load at
  the final size. Tag: `390x844,1600x1000` lands on band 515.8 with 48 own
  nodes and 815 document nodes, identical to the direct 1600 load;
  `1600x1000,390x844` lands on 800.4 with 51 and 818, identical to the direct
  390 load. Group: 403.0 with 53 and 1929, and 1177.4 with 54 and 1930, both
  identical. Left edge x 27 and zero horizontal overflow at every step, 7 type
  pairs at every one. No fold froze on the crossing either way. The only output
  a resize produces is the two window error events in N2, on the tag page, in
  both directions; the group page's resizes produce none.
- **The empty pane a stranger can reach.** A real click on "This tag" on
  `/tags/3` leaves a pane holding the filter toolbar and "0-0 of 0" and nothing
  else, with no empty state anywhere in it. That is Stash's own
  `FilteredSceneList` at zero results, identical with the switch off, so it is
  parity rather than a finding, and the scope control states its own
  consequence ("THIS TAG, 0 scenes") before the click. Recording it because it
  is the most reachable blank screen on either page and 6.22 rule 3 will want
  it when empty states are designed.
- **Edit hand-off and hand-back, three cycles each.** Tag: 48 own nodes and the
  owned body class, Edit gives `.detail-header edit full-width` with 17 inputs,
  **0** own nodes and no body class, Cancel returns 48 own nodes, band 515.8
  and 0 orphans; document nodes 815 then 764 then 808, and 808 repeating.
  Group: 53 / 0 with 16 inputs / 53, band 403.0, 0 orphans, document nodes 1929
  then 615 then 650 repeating. Zero errors, zero swallowed mutations, no
  orphaned `refract-tr-*` or `refract-gr-*` node outside the page root at any
  point. Both Cancel buttons read "Cancel", sentence case.
- **Navigation, five leave-and-return cycles on each page, by real click.** Tag,
  out to `/tags/1` and back with `history.back()`: own nodes 48, band 515.8,
  document nodes 837 and 0 orphans on every one of the five returns; forward
  restores `/tags/1/scenes`; back returns to 48 own nodes; **two** "owns" lines
  in the console for eleven navigations rather than one per visit. Group, out to
  `/studios/1` and back: 53 own nodes and band 403.0 every time, document nodes
  669 steady after the first return, 0 orphans, forward and back both correct,
  two "owns" lines.
- **The scope control, live, in both directions.** A real click on "This tag"
  takes `data-scope` from `all` to `own`, the rail from 2 visible to 7, and the
  pane from 20 cards to 0; a real click on "With all 34 sub-tags" takes all
  three back. Focus, `aria-pressed` and the arrow model are in section 2.
- **Tab switching.** A real click on Performers takes the route to
  `/tags/3/performers` and `/groups/1/performers` with the band unchanged (48
  and 53 own nodes, 515.8 and 403.0) and the rail unchanged.
- **The group's URL menu.** Real click: `aria-expanded` false to true to false,
  menu 283 x 77.6 on `rgba(20, 20, 24, 0.97)` at 12px radius, focus on the
  toggle, and its two items are the group's raw URLs. The tag page draws no such
  control and correctly so: Stash's tag type carries no `urls`.
- **The favourite.** `aria-pressed="true"`, `title` "Remove from favourites"
  (British English, sentence case), 26.6 x 26.6 with a 44-row hit band at 390. A
  real click was swallowed as a `TagUpdate` and the control correctly did not
  move.
- **Every reveal, at 390, with its state.** Tag: "Show all 6 aliases", "More" on
  the description and "Show all 34 sub-tags", each carrying `aria-expanded`;
  the theme's own page at the same width draws "All 34 sub-tags" with no
  `aria-expanded` at all, so the owned page is the better half here. Group at
  390: "More" with `aria-expanded`. At 1600 neither page draws a reveal,
  because nothing is clipped, which is the measured rule rather than a count.
- **The sub-tag budget under real Tab presses, tag 44** (140 sub-tags). One
  press: run 112.8 tall with `max-height: 112.8px`, **56 of 140** chips fully
  inside, `scrollTop` **0**, control reads "Show all 140 sub-tags",
  `aria-expanded` false, band 315.0. Seventy-seven presses: run **290.3**,
  `max-height: none`, **140 of 140** inside, `scrollTop` **0**, the first chip
  still at y 232.3, control reads "Show fewer", `aria-expanded` true, band
  492.5. Held identically at 78 and 81. Every focused chip took
  `outline: rgb(251, 146, 60) solid 2px`, the house ring.
- **Degradation, all five conditions, both pages.** Reduced motion: **0 of 186**
  elements in the tag band and **0 of 117** in the group band report a
  transition or an animation at 390, against 50 and 13 in the plain case.
  Reduced transparency: blur layer `filter: none`, `opacity: 0.35`, in both
  modes on both pages. Lite: the blur layer computes `display: none` on both,
  and **zero elements in the whole document compute a `backdrop-filter`**,
  which is one better than round 4 measured. Light: both bands draw at the same
  box as dark (515.8 and 403.0 at 1600, 800.4 and 1177.4 at 390), zero errors.
  No element inside either band computes a `backdrop-filter` in any tier, in
  any mode: the bands blur a background IMAGE rather than the backdrop, which
  is one raster instead of a compositor layer and is stated in both sheets.
- **Sparse and container cases at 390**, unset key: tag 41 draws a 228.6 band
  with 28 own nodes and 6 type pairs, tag 43 draws 303.3 with 28 and 6, tag 44
  draws 395.1 with 31 and 6, group 2 draws 234.0 with 17, 5 pairs and no sleeve
  at all, group 3 draws 822.6 with 40 and 6. Zero errors, zero orphans and zero
  horizontal overflow on all five. Every one reproduces round 4's figure
  exactly.
- **Inventory against the theme's own page, same entity, same fixture.** Text,
  links, images, buttons and `aria-expanded` compared at 1600 and 390 on both
  pages, switch on against switch off. **Zero links that the theme's page draws
  are missing from the owned page**, at all four combinations. Everything else
  the diff turns up is a documented replacement: the tag page prints
  `stashdb.org` as a pill plus the identifier where the theme prints
  `https://stashdb.org/graphql` plus the identifier; the labels move from
  "Description:" and "Sub-Tags:" to the house eyebrow; "Parent Tags:" becomes
  the lineage row above the name, which is a `<nav aria-label="Parent tags">`
  so the label survives for a screen reader; the group prints "2 h 29" and
  "8 Oct 2021" with the exact timestamp and the full date in `title` where the
  theme prints "2:29:00" and the long date; and the group's back cover moves
  behind the flip, which is P6's legitimate case rather than a loss. The owned
  pages ADD: a named favourite control where the theme's page has two unnamed
  `minimal` buttons, three disclosures carrying `aria-expanded` where the theme
  has one bare button, and the recursive sub-group count.
- **The stand-down on the user's own Stash, with no key set.** `/tags/376`:
  **0** own nodes, no owned body class, Stash's own seven-tab page under
  `detail-header full-width refract-eh-banded`, zero window errors, and one
  console line, `[refract-tag] TagPage not patchable on this Stash, so the
  theme's tag page is in use. The override point arrives upstream in 3050d900
  (PR 6967) ...`. `/groups/1`: the same, with Stash's three-tab page under
  `detail-header full-width` and the matching `[refract-group]` line. One
  swallowed write on each, which is stash-tv's `ConfigurePlugin`.
- **The two settings rows on :9998.** Both render **checked and disabled** with
  no key set, both carry `class="setting refract-setting-inert"`, the switch
  takes `cursor: not-allowed`, and the note beside it reads exactly **"Your
  Stash cannot hand this page over yet"** at `--fs-xs` / 400 in
  `rgba(255, 255, 255, 0.55)`, right-aligned under the switch. The input's
  `aria-describedby` names the note FIRST and the help second, so a screen
  reader hears why before it hears what. The help paragraph ends "Your Stash
  cannot hand the tag page over yet, so there is nothing for this switch to
  change until a later Stash release adds it", with "group" in the group row.
  All nine rows in the drawer read checked from an absent key; seven are live,
  these two are inert. The drawer is titled "Pages and lists Refract draws" with
  the two bands "Pages Refract draws itself" and "Lists drawn in one piece", and
  the intro says "They are all on. Turn one off and its 1.24 page or list comes
  back". Zero errors on the settings route.
- **Contrast, from rendered pixels, both modes.** Every element in the band
  carrying its own text node, composited over the modal pixel of its own box.
  Tag 3, 60 elements at 1600: worst **5.35** dark ("scenes", the scope noun) and
  **6.41** light (the same string); 63 elements at 390 dark: worst **5.47**.
  Group 1, 30 elements at 1600: worst **5.96** dark (the alias) and **6.25**
  light; 20 elements at 390 dark: worst **6.11**. These reproduce round 4's
  table to within four hundredths (5.34 / 6.37 and 5.95 / 6.26). The one
  reading under the floor in each run is the 28px display title at 1.16 dark
  and 1.22 light, which is the method rather than the page: its box is mostly
  ink, so the modal pixel reads the ink as the ground. Re-sampled against a
  strip above it, **nothing on either page in either mode is under 4.5**.
- **Token compliance, read out of the two sheets.** `border-radius` resolves to
  `var(--radius-sm)` x10, `var(--radius)` x6, `var(--radius-pill)` x1 and `50%`
  x1, with no literal. Every `font-size` is a scale token. Every `box-shadow`
  that is not `none` is either the house focus ring
  `0 0 0 2px rgba(var(--accent-rgb), 0.15)` from 6.6 or a
  `0 0 0 1px var(--glass-border)` hairline. Neither sheet declares a
  `backdrop-filter` except to strip one. The scope control's rectangle rather
  than pill is 6.23 taken deliberately, with the reasoning in the rule's own
  comment.

---

## 5. What could not be exercised, and why

- **Save.** Unchanged from rounds 2, 3 and 4: the guard's stub is not shaped
  like a real response, so Stash treats a swallowed `tagUpdate` or `groupUpdate`
  as a failed save and keeps the form open, and the hand-back correctly does not
  fire. Cancel proves the signal on both pages three times over.
- **Flipping the switch mid-session.** The seeds pin `Storage.prototype`, which
  is what makes them survive refract's boot pull and is also what makes the
  value immovable inside the run. What I did verify instead is the contract in
  the source and the two ends of it on the live build: `ownTagPageEnabled()` and
  `ownGroupPageEnabled()` both read `readSetting(KEY) !== "0"` on every render,
  the `-off` seed leaves zero own nodes and zero orphans on both pages, and the
  unset and explicit-`"1"` runs are identical.
- **The eight accents.** Measured in the fixtures' default orange only, in both
  modes. Every accent-carrying value read back as a `var(--accent-rgb)`
  derivation.
- **Real artwork under either band.** Both fixture covers and the tag image are
  flat gradients, so the veil, the 0.55 blur ground and the
  reduced-transparency treatment are still unjudged over detailed art.
- **Writes on the group page**: sub-group reordering, Add and Remove, and
  setting a rating. The Sub-Groups pane is Stash's own `GroupSubGroupsPanel`
  rendered unchanged, so those three are Stash's controls in Stash's panel, but
  I did not fire them.
- **The scope control's exception branch on a natural tag.** The fixture holds
  no tag whose counts differ per destination per scope, so
  `data-refract-other-scope` was not needed on any destination that would
  otherwise have been hidden. Tag 43 carries one marker and it changes nothing
  there.
- **A released Stash that can host either page.** No released Stash carries the
  override point; everything except the stand-down measurements is the
  development build.
- **A full Tab-order walk.** Round 4 recorded the band's twenty stops through a
  `focusin` listener and found them in reading order with the house ring on
  every one. This round exercised the keyboard where a fix had moved something
  (the scope control's arrow model, the sub-tag budget's 81 presses, the three
  confirmations' Enter, Tab-then-Enter and Escape) and confirmed the house ring
  `outline: rgb(251, 146, 60) solid 2px` on every focused chip, but it did not
  repeat the whole twenty-stop walk. Nothing in this build moved a control
  relative to round 4's measurement: the band's box, its own node count and its
  type census are identical at every width.
- **Stray browsers.** Four other `refract-probe` Chrome profiles were alive on
  this machine during this session, belonging to four other live lanes' probes
  on ports 9223 and 9241. None is attributable to a PID this run spawned, and
  nothing was killed. The machine carrying five probes at once is why several of
  this lane's runs took two to four minutes each.

---

## 6. Ledger

**Writes, checked afterwards.** `{ configuration { ui } }` on :9994 holds no
`refract` key at all. On :9995 it holds a top-level `refract` key whose value
is `null`, which carries no preview key of anyone's and which
`taggroup-fixes-4` recorded and did not remove for the same reason: taking the
key out would need a `configureUISetting` write, which is the one thing the
guard exists to prevent. On :9998 the `refract` object holds **52** keys and
**none of them is an `own*` or a `webgl*`**, so nothing needed removing and
nothing was removed. Nothing this lane did reached any database; the only
swallowed entity mutation in the whole session is one `TagUpdate` from a
deliberate click on the favourite.

**Rows to add.**

- **New: the owned studio and group bands both give the rating stars a
  one-axis floor, on a premise the theme's own page disproves.** N1 above. The
  same sentence appears in `pages-studio/src/styles/responsive.css` and
  `pages-group/src/styles/responsive.css`, and the theme's
  `08_misc_mid.css:8884` gives `.detail-header:has(.group-head) .btn` both
  `min-height` and `min-width` at 44 !important. It wants deciding once for
  both owned pages rather than twice.
- **New: an owned page's own `ResizeObserver` raises two window `error` events
  per resize.** N2 above, and it is the tag page only: the theme's own page
  raises none on the same resize, and the group page raises none on either of
  its own. The same `ResizeObserver`-plus-`setState` shape is in `ChipRun`, the
  tag `Description` and the group synopsis, and only the tag band runs three of
  them at once, so the row is worth keeping for whichever lane next opens that
  shared shape rather than for these two pages alone.
- **New (theme-wide, foundations'): `gap` above the ladder's top rung.** The
  gap scale stops at `--gap-xl` (1rem) and all four owned pages declare section
  gaps above it in literals: `pages-group` writes 2.25rem, 1.5rem and 1.25rem,
  `pages` writes 3rem, 2.25rem, 1.25rem, 25px, 22px and 27px, `pages-studio`
  writes 14px and 8.4px. 3.6 says a new `gap` picks a step, and there is no
  step to pick above 1rem. Either the ladder gains a rung or the rule gains an
  exception for section-level gaps; it is `01_tokens.css`'s call and it reaches
  four surfaces, not one.

**Rows confirmed still true, unchanged.**

- **Stash's `.collapse-button` carries no `aria-expanded`.** Still `null` on the
  owned tag page in both modes, and the control still round-trips correctly
  (band 515.8 to 571.8 and back).
- **Stash's tag chips announce the hierarchy divider.** Still reading
  `Usage axis|` and `Tattooed|` in the text of both pages.
- **Escape does not dismiss Stash's `AlertModal`.** `.modal.show` stays at 1
  through Escape on all three confirmations.
- **The reduced-transparency row loses its tag and group halves for good.**
  Both bands answer 0.35 with `filter: none` in both modes, four readings out of
  four. The outstanding arms are `pages-studio` at 0.12 and the theme's banded
  entity head.
- **The disclosure weight row is settled for these two pages.** All three tag
  reveals and the group's synopsis reveal compute `--fs-sm` at 500. The last
  answer is `pages/`'s `.refract-pr-more` at `--fs-base` / 600.
- **The Custom Fields residual.** 14px / 600 title case, the largest and
  boldest string in the lower half of the tag band, at the theme's page's ink.
  It closes when someone decides whether a Stash component inside an owned band
  may be restyled into the band's vocabulary, which is a question for all four
  owned pages.
- **Still open, untouched:** one veil token for the four bands; the
  `--danger-tint` and `--scrim` ink tokens with their thirteen literals; the
  hand-over contract and the standby stage across five routes; the studio
  page's scope control wanting `data-refract-other-scope`.

**One row that can be narrowed.** The inherited touch-floor row about inline
links inside a detail band no longer needs a tag or group arm for the four
controls F2 named: they measure 45 and 46 rows. What remains under the floor on
either page is Stash's own `span.tag-item.tag-link.badge`, at **22 x 23 rows on
the owned pages against 19.7 x 20 to 21 on the theme's**, so the owned pages
are the better of the two and the row is Stash's markup on both. Thirty-six of
them are the tag page's primary navigation at 390, which makes it the largest
remaining touch-floor gap on either surface and worth naming as such rather
than leaving inside a general row.
