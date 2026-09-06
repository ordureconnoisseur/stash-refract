# Owned performer page: review

Reviewed on the deployed 1.25.0 candidate (`C:\Users\ethork\.stash\plugins\refract\`,
`refract.yml` version 1.25.0, `DEPLOYED_FROM.txt` tail
`4cfc936 entity-pages (overseer, v1.25.0 FINAL CANDIDATE) 2026-09-06 20:09`,
parity 50/50), through the auth proxy on :9998. Lane `review-performer`,
probe port 9236, own copies of `probe.js` and `stamped.sh` plus a
multi-step CDP driver (`drive.js`) that dispatches real
`Input.dispatchMouseEvent` and `Input.dispatchKeyEvent`, so hover and
keyboard were exercised with a real pointer and real keys rather than
synthetic events. Every run carried a single fetch/XHR guard that
records every GraphQL operation and refuses every write. Nothing was
written: after the runs `{ configuration { ui } }` holds no
`refract.ownPerformerPage`, no webgl key, and no changed card key.

Entities: 265 (Ai Uehara, full data, 2 scenes), 1024 (Ashley, 743
scenes, Ascension stats), 257 (August Ames, 3,710 characters of
details, 17 tags, 14 co-performers), 775 (Alehia, the sparse case:
no image, no rating, no tags, no details, no relations, every count
zero), plus 513 and 1358 found while sweeping.

---

## 1. Verdict

This is safe to offer as a preview: it mounts deterministically, it
never writes anything Stash would not have written, and across five cold
loads and five round trips it produced identical DOM and zero console
errors. What would embarrass the author first is the standing row
printing **"RANKING 493 of 492"** on every unranked performer, which is
769 of the 1,261 performers in this library and reads as a wrong number
in 21px bold on the second line of the page. Second is the keyboard:
three of the five keybinds Stash gives a performer page (`r` rating,
`e` edit, `f` favourite) do nothing here, and only one of the three is
in the build log's open list.

---

## 2. Findings, ranked by how often a user would hit them

### F1. "RANKING 493 of 492" on every unranked performer

**Steps.** Any width, either mode. `/performers/775` (also 513, 1358,
and every performer with `rating100: null` while the Ascension plugin is
installed). Read the standing row.

**What happened.** The Ranking cell reads `493 of 492`. Ascension's own
badge on the same row reads `Unranked`.

**What should happen.** No Ranking cell, as on the patched page, which
draws none for these performers.

**Why.** `pages/src/performer/useRank.ts` reads the badge's `title`
rather than its text, which is the correction the build log records
against the map. For an unranked performer Ascension still writes a
title, and it is
`Battle Rank #493 of 492 performers (Ascended Score: 0.00) (Rating: 1/100)`,
so `BADGE_TITLE` matches and the page prints the placeholder. The
visible text (`Unranked`), the score (`0.00`) and the position exceeding
the field size are each a tell the parse ignores. `refract.js` gets this
right by a third route: `body.refract-has-ascension` is absent on exactly
these performers.

**Rule.** P8 (never claim knowledge the theme does not have) and 6.22
rule 2 (absent is a state and says so).

**Fix.** Build. Reject a title whose position exceeds its field size, or
whose badge text is not a number.

**Frequency.** 769 of 1,261 performers here (61%).

---

### F2. `r`, `e` and `f` do nothing on this page

**Steps.** 1600x1000, dark, `/performers/265`, focus the body, press
`r` then `3`; press `e`; press `f`. Repeat with the switch off for
comparison.

**What happened.**

| Key | Owned | Patched |
|---|---|---|
| `r` then `3` (set rating) | nothing | `PerformerUpdate` |
| `e` (edit) | nothing | edit form, `.detail-header.edit`, 30 inputs |
| `f` (favourite) | nothing | `PerformerUpdate` |
| `c` / `g` / `m` (tabs) | route changes | route changes |
| `,` (collapse) | nothing (settled, section 8) | nothing |

**Why.** Measured by wrapping `Mousetrap.bind`/`unbind` from a
prescript. On the owned page our `e` and `f` bind once at t+928ms, and
Stash's own `ItemList` inside the Scenes panel binds `e` and `f` over
them at t+989ms, t+997ms and t+1064ms. Our effect's dependencies
(`[owning, startEdit, toggleFavourite]`) are stable, so it never rebinds
and never wins them back. Stash's `Performer.tsx` binds `e`, `f`, `,`
and `r` in a `useEffect` with **no dependency array**, so it rebinds on
every render and always ends up last. `r` is not bound at all here:
`useRatingKeybinds` is not exported, which the build log already lists.

`c`, `g` and `m` survive only because nothing else binds them.

Note for whoever fixes this: `Mousetrap.trigger("m")` and
`trigger("e")` are not a test of this. `trigger` dispatches to whatever
is bound at the moment it is called and bypasses the document handler,
so the build log's "verified live" line for `m` would have passed for
`e` too on a page where a real `e` does nothing.

**Rule.** P6, and 10.3 "nothing Stash could do before has become
impossible".

**Fix.** Build. Rebind on a ticking dependency the way Stash does, or
bind through a handler that is re-registered after the panel mounts.

---

### F3. The read-out grid is ragged, and its balance formula is wrong

**Steps.** 1600x1000, dark or light, `/performers/257`.

**What happened.** Six columns. Row 1 holds six tiles. Row 2 holds four
(Height, Weight, Measurements, Breast type) and then **two empty cells**
inside the plate's border. Tattoos and Piercings each take a full row.
The last row holds Died and Stash IDs and then **four empty cells**. The
gaps are visible in both modes because the plate carries hairline
dividers all the way across.

`/performers/513` (one tile) draws two columns: `Gender Female` at 564px
and 564px of nothing. `/performers/775` (no tiles) still renders the
plate, 1131 x 2px.

**What should happen.** The build log's own words: "the read-out grid
balances its columns... The patched page draws six fixed columns and
leaves the sixth cell of the second row empty, which is the case
`data-refract-cols` was written for and did not fire on." The owned page
reproduces that failure at a larger scale.

**Why.** `Readout.tsx:139`,
`cols = Math.min(6, Math.max(2, Math.ceil(tiles.length / 2)))`. It
counts `wide` tiles (Tattoos, Piercings, and the extension slot) as
ordinary ones and does not account for the row breaks a full-width tile
forces, so `n = 14` asks for 6 columns when the 12 ordinary tiles are
split 10 + 2 by the two wide ones. The `max(2, ...)` floor is what makes
a single tile sit beside an empty cell. And
`if (!tiles.length && !extension) return null` never fires, because
`ExtensionSlot` is always a truthy element even when `custom_fields` is
`{}`.

**Rule.** P7 (space goes to density), 6.22 rule 1 (an empty slot carries
information; a row of nothing does not).

**Fix.** Build for the count, design for what a short read-out should
look like.

---

### F4. A plugin that injects into Stash's action row is left floating

**Steps.** Any performer, any width. Look at the bottom-left corner.

**What happened.** `performerSource`'s two controls ("Better image…
3598x3328", "Back image… default") render in
`span#psrc-find-btn.psrc-wrap.psrc-float`, `position: fixed`,
`z-index: 1200`, at `[18, 935, 360, 47]`. On the patched page the same
two buttons sit inline in the action row beside Merge... and Submit to
Stash-Box. At 390 and at 807 the floating box sits over the band and
over Refract's own mobile dock.

**What should happen.** Either the plugin finds a home on this page or
the page states that it will not. It is the plugin's own fallback
rather than a Refract bug, but the fallback only fires because the owned
page renders no `.detail-header`, and the result is a control floating
over unrelated content on every performer page.

**Rule.** 6.20 (theming third-party plugins), and open item 6 in the
build log, which covers plugins patching `PerformerDetailsPanel` but not
plugins that inject into the action row by selector.

**Fix.** Design decision first (does the action row take injected
children?), then build.

---

### F5. Advanced Rating criterion tags stop being read as scores

**Steps.** 1600, either mode, `/performers/257`, compare the tag row
with the switch off.

**What happened.** The owned page renders all 17 tags as identical
chips, eight of which read `Ass ★: 5`, `Body Overall ★: 5`,
`Breasts ★: 5`, `Energy & Presence ★: 5`, `Face ★: 5`, `Genitals ★: 4`,
`Sluttiness ★: 5`, `Technique ★: 4`. The patched page splits them:
`refract.js` (`refractPhCats`, around line 11230) turns each into a
labelled meter with a track and a fill (`ASS 5 of 5`) and keeps the nine
real descriptors behind a `9 tags` count.

**What should happen.** Either the meters, or a documented decision not
to have them. The build log's "deliberate difference 2" covers replacing
the `4 tags` disclosure with chips; it does not mention the meters, and
they are one of the theme's own features on this exact surface.

**Rule.** P3 (emphasis is earned: a score rendered as a chip is a string,
rendered as a meter it is data), and the review template's rule that
every difference from the theme's version is either a documented
decision or a finding.

**Fix.** Build.

---

### F6. Escape does not close the delete confirmation

**Steps.** Any performer, click **Delete**, press Escape.

**What happened.** Owned: the dialog stays open, focus stays on
`div.fade.modal.show`; only Cancel closes it. Patched: Escape closes
Stash's dialog.

**Why.** `ActionBar.tsx` uses Stash's `AlertModal`, which renders
`<Modal show={show}>` with no `onHide`, so react-bootstrap has nothing to
call. Stash's own performer delete dialog is a different component and
does hook it.

**Rule.** 6.14, and 10.3's "nothing Stash could do before has become
impossible". Escape is the standard way out of a destructive
confirmation.

**Fix.** Build. Wrap `AlertModal`, or use the modal Stash's own delete
uses.

**Also, for the record and not a defect:** the copy changed from "Are
you sure you want to delete August Ames?" to "Delete August Ames?" over
a `Delete` button. That is 6.21-compliant and shorter; it also removes
the only sentence that says the action cannot be undone.

---

### F7. The sparse performer gets a 575px band of nothing

**Steps.** 1600x1000, dark, `/performers/775`. Screenshot:
`shots/13-owned-775.png` in the lane scratch.

**What happened.** The band is 575px tall because the card is 509px; the
head carries 146px (the name, four buttons, `SCENES 0`, the bogus
ranking, and five empty stars). The remaining ~400px is the default
silhouette blurred to a grey smear. The patched page's band for the same
performer is 442px.

**What should happen.** 6.22 rule 3: an empty screen says what would
fill it and offers the action. This one offers Auto tag and Delete and
says nothing. Rule 1: the blurred backdrop here is Stash's shared
placeholder, so the band's ground is the same grey smear on all 234
performers with no image.

**Rule.** 6.22 rules 1 and 3, P7.

**Fix.** Design.

---

### F8. Details is clamped to six lines with no way to read the rest

Confirmed, as briefed.

**Measured.** `/performers/257`, `p.refract-pr-details-body`,
`-webkit-line-clamp: 6`, `clientHeight: 126` against
`scrollHeight: 882`, 3,710 characters of which about 530 are visible.
No expander, no scroll, no `title`, `cursor: auto`, and clicking does
nothing. Stash's own page renders a `TruncatedText` that expands, and
carries `showAllDetails` / `compactExpandedDetails`.

**Not a regression against the theme.** The patched page clamps the same
field to **one** line (48px) and also does not expand on click, so the
owned page shows six times more. It is listed this high because it is
the second thing a reader notices on a performer with a biography, and
because the switch's help text presents the lost Stash settings as a
preference change rather than as "you cannot read this field".

**Fix.** Design, then build. Both pages want the same answer.

---

### F9. Leaving the owned page is one-way until you leave the route

**Steps.** `/performers/265`, click **More actions**.

**What happened.** The page hands over to Stash's component in view mode
(correct, and P6 is answered: Merge... and Submit to Stash-Box are one
click away). It never comes back. Clicking a tab afterwards stays on
Stash's page. Edit then Cancel leaves Stash's view page. Only leaving
the route restores the owned page, which was verified: performers list
and back gives `owned: true` again, and five such round trips were
identical.

**What should happen.** Edit is the documented, accepted cost. **More
actions** is not the same bargain: a user clicks it to look at the menu,
and the page they came from does not come back.

**Rule.** Not a rule violation so much as an undocumented half of a
documented decision. Build log open item 4 says the three controls are
"one click further away"; the cost is actually one click plus a
navigation.

**Fix.** Build (reset `mode` to `view` on the next `tabKey` or
`performer.id` change), or design (say so in the switch's help text).

---

### F10. The alias disclosure is under the touch floor at 390

**Steps.** 390x844, `/performers/265`.

**What happened.** The `all 6` button measures **33 x 22**. Every other
control the page owns takes the 44px floor at this step (Edit, Auto tag,
More actions, Delete and the five stars all measure 44 tall). It carries
no `aria-expanded`. Its two states read `all 6` and `fewer`.

It works: click expands the row from 25px to 83px, click again collapses
it.

**Rule.** 10.3's 44px touch floor, which `responsive.css` applies at 820
and below to everything else.

**Fix.** Build for the size, one word for the copy (`all 6` / `fewer` is
a mismatched pair).

---

### F11. Contrast on the band moves with the portrait

Measured from rendered pixels (modal ground inside each element's box,
the element's own `color` composited onto it), 1600, `/performers/257`,
whose portrait is bright and warm:

| Element | Dark | Light |
|---|---|---|
| Name | 7.77 | 14.11 |
| Standing label | **3.97** | 6.49 |
| Standing value | 7.83 | 13.96 |
| Standing tail | 4.60 | 6.46 |
| Alias chip | 6.51 | 12.73 |
| Edit | 4.59 | 11.11 |
| Delete | 6.24 | 9.03 |
| Tile label | 6.12 | 6.90 |
| Tile value | 15.27 | 16.42 |
| Stash ID pill | 6.28 | 9.98 |
| Tag chip | 13.86 | 13.31 |
| Details | 15.46 | 15.78 |
| Tab, active | 6.64 | **3.45** |
| Tab, idle | 6.29 | 6.92 |

The build log reports 5.95 for the standing label on 265; on 257 the
same element measures 3.97, because the veil's stops are fixed and the
photograph under them is not. It clears the 3:1 secondary floor, so this
is a note rather than a failure, but the floor is not guaranteed by the
design: it is guaranteed by the portrait.

The active tab at **3.45:1 in light mode** is below the 4.5 reading
floor, and it is the theme's shared tab recipe rather than this page's,
so it belongs to the light-contrast lane; it is recorded here because it
was measured here.

---

### F12. Smaller things

- The band's own type carries **nine** size/weight pairs (excluding the
  card and the plugin slot) against 10.3's six or seven: 28/600, 21/600,
  14/400, 12.88/400, 12.25/400, 12.25/600, 11.2/500, 11.2/600,
  10.08/600-uppercase. Every size is a ladder step; no literals in the
  three stylesheets. Worth a pass, not urgent.
- The Stash ID pill is a link and has no hover state. Same on the
  patched page.
- Lite mode leaves `filter: blur(52px) saturate(1.18)` on a 1899 x 818
  element. Nothing else on the surface changes in lite, so lite is
  effectively undefined here rather than degraded. One raster, so the
  cost argument holds; the point is that P5's five conditions are four
  here.
- `Weight` shows `52 kg` where Stash shows `52 kg (115 lb)`. The
  imperial subtraction is deliberate and documented in `format.ts`;
  recorded so the fix lane does not read it as a gap.
- A keyboard user hits a 0x0 focus stop inside the header card (the
  second anchor of Stash's `GridCard`). It is Stash's card, so it is on
  the grid too.

### Cross-lane

With `refract.webglSceneGrid` on, switching to Galleries and back to
Scenes throws
`Uncaught TypeError: Failed to execute 'createRadialGradient' on 'CanvasRenderingContext2D': The provided double value is non-finite.`
It reproduces with `refract.ownPerformerPage` **off**, so it belongs to
the scene-grid lane, not this one. The two switches otherwise coexist:
the canvas mounts inside the owned page's tab panel, 560 nodes, no other
error.

---

## 3. What passed

Do not re-verify these.

**Stability.** Five cold reloads: identical every time (621 nodes under
`#performer-page`, 10 tiles, 6 tabs, one `.refract-pr-band`, one
`#performer-page`, zero errors). Five client-side round trips through
the performers list to five different performers: owned every time, no
stray nodes. Browser back twice and forward once across a pushed
history: correct route, correct ownership, no orphan band. Flipping
`refract.ownPerformerPage` to `0` mid-session and navigating gives
Stash's page with `.refract-ph` and `.detail-header`; flipping back
gives the owned page. No reload needed either way.

**Tabs.** All six (Scenes, Galleries, Images, Groups, Appears With, and
the third-party Edit Tags) mount, update the URL, and keep Stash's
filter toolbar, sidebar, saved filters, page size, display mode and
pagination. Appears With on 257 renders 14 performer cards. `history.replace`,
so tabs do not fill the back stack.

**Edit hand-off.** Click Edit: `.detail-header.edit` with 35 inputs, and
Refract's own edit restyle applied (`.refract-pe-hide-male`). The
**Scrape with…** menu opens with eight entries and **Escape closes it**.
Cancel returns to Stash's view page. Zero errors on both paths.

**More actions.** Stash's row appears in view mode carrying Edit,
Auto tag…, Merge..., Submit to Stash-Box, Delete. P6 is answered.

**Writes.** Each control fires exactly one mutation and no more, all
refused by the guard: favourite button `PerformerUpdate`; the card's own
favourite `PerformerUpdate`; third star `PerformerUpdate`; Auto tag
`MetadataAutoTag`. Nothing was written; the server's `configuration.ui`
is unchanged and holds no preview key.

**Customiser.** Seeding `refract.pcHideStats`, `refract.pcHideTier` and
`refract.pcHideName` hides the stat strip, the tier ribbon and the name
banner **on the header card**, because the header card is Stash's
`PerformerCard` and the body classes reach it unchanged. This is the
argument for the whole design and it holds.

**The card flip is wired.** Build log open item 2 is closed: the flip
tab sits at the card's right edge at `opacity: 0`, reaches `opacity: 1`
on a real pointer hover, and clicking it adds `refract-show-back` and
renders the back face (`RATINGS / TOP SCENE / MEAS / HEIGHT / CAREER`).

**Ascension.** The stats grid and Past Matchups render inside the
read-out plate under an `ASCENSION` eyebrow on 265, 257 and 1024, styled
by `13_plugins` as before. Advanced Rating's chip renders inside
`.quality-group` and keeps its score. Contract 5.1 (the group's React
children never change) held through every interaction.

**Focus.** A `2px solid` accent outline on every control in the band and
the tab strip: the card link, the card favourite, the flip tab, the head
favourite, each external-link button, Edit, Auto tag, More actions,
Delete and each of the five stars.

**Hover** (real pointer): the idle tab, Edit, Auto tag, More actions,
Delete, the favourite and the tag chips all change; the flip tab
reveals.

**Widths.** 1440 / 968 / 807 / 600 / 390, dark and light: **no
horizontal overflow at any step**. The reflows land as documented (head
splits at 1400, card 240 and three columns at 1200, card 200 and two
columns and the 44px floor at 820, card centred and out of the column at
600). At 390 the tab strip is 336 inside 390; the patched page renders
366 from x=27 and overflows by 3.

**Light mode.** Correct throughout, including the two defects the build
log records fixing: the Stash-ID pill is `#511C81` on white (9.98:1) and
the action row keeps its own ground.

**Reduced motion.** `matchMedia` confirmed on: icon and favourite
transitions become `none`, running animations under `#performer-page`
drop from 3 to 0. **Reduced transparency**: the blur becomes an
`opacity: 0.35` wash with `filter: none`.

**Accent.** Seeding a different accent moves Edit, the active tab and
the Stash-ID pill together to the new hue. The three stylesheets carry
no hardcoded accent and no `font-size` literal; the only literal colour
is the veil's neutral `rgba(10,10,10,...)`, which `responsive.css:251`
overrides for light.

**Field inventory against Stash's `PerformerDetailsPanel`.** Every field
Stash draws is reachable: gender, age (or age at death), death date,
country, ethnicity, hair, eyes, height, weight, measurements, breast
type, tattoos, piercings, stash ids, details, tags, custom fields.
Career length is the standing row's `Active` cell, which is correct on
this Stash: 0.31.1 dropped `career_length` as an output field in favour
of `career_start` / `career_end`, so the patched page's Career length
tile is the legacy one. Penis length and circumcised are gated to male
performers.

---

## 4. What I could not exercise, and why

- **Male-only fields** (penis length, circumcised). This library holds
  no male performers, by policy. The gate is in `Readout.tsx` and reads
  correctly; it was not rendered.
- **Seven of the eight accents.** One alternative accent was measured
  live and the stylesheets carry no hue, so the other six are inferred
  rather than seen.
- **A Stash without the plugins.** Every measurement was against the
  user's live set (Ascension, Advanced Rating, performerSource,
  multiView, the tag editor). F1 and F5 are both plugin-conditional, and
  a clean Stash would show neither. The capability stand-down path (a
  missing `PluginApi.components` entry) was not forced.
- **Save from the edit form.** The guard refuses `PerformerUpdate`, so
  the state after a real save was never reached. The same is true of a
  real delete, a real merge and a real Stash-Box submission: those
  dialogs were confirmed to open, not to complete.
- **Rating systems other than stars.** This Stash is on stars, so the
  decimal and ten-point paths through `RatingSystem` and through Stash's
  `r`-prefixed keybinds were not seen.
- **Selection and bulk edit inside the tab panels**, beyond confirming
  the panels are Stash's own components and their toolbars render.
- **A real touch device.** The 44px floor was measured as geometry at
  807, 600 and 390.
- **`prefers-reduced-transparency` and `prefers-reduced-motion`
  together.** Setting both features in one `Emulation.setEmulatedMedia`
  call left reduced motion inert in this rig; each was verified on its
  own instead.
