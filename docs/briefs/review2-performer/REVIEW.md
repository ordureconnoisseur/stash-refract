# Owned performer page: review round 2

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\` (`DEPLOYED_FROM.txt` tail
`FULL TREE 8f08057 entity-pages (overseer, v1.25.0 candidate after fix
round 1) 2026-09-07 01:03`, parity 50/50; `refract.js` sha1
`8290d533c238868e87eaca833cbab6fb8b04a47b`), served by the user's own
Stash through the auth proxy on :9998. Lane `review2-performer`, probe
port 9240, own copies of `probe.js` and `stamped.sh` plus a multi-step
CDP driver (`drive.js`) that dispatches real `Input.dispatchMouseEvent`
and `Input.dispatchKeyEvent`, so hover and every keybind below were
exercised with a real pointer and real keys, never `Mousetrap.trigger`
and never a synthetic `MouseEvent`.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js` and exactly one seed
(`pre-own-on.js` / `pre-own-off.js`, locked on `Storage.prototype`).
Nothing was written: after the whole matrix
`{ configuration { ui } }` holds 53 `refract` keys and not one `own*`
or `webgl*` among them, and no `lightMode` or `liteMode`. The only
swallowed write not fired by a control under test is the stash-tv
`ConfigurePlugin` the ledger already records.

Entities: 257 (August Ames, rich, ranked, 3,710 characters of details,
17 tags, 262 scenes), 265 (Ai Uehara, gold, ranked), 513 (one read-out
tile), 775 (Alehia, sparse: no image, no rating, no tags, no relations,
every count zero), 1358 (Cherry Kiss, twelve aliases, unranked).

---

## 1. Verdict

This is safe to offer as the default, not merely as a preview: every one
of round 1's twelve findings that the two fix lanes took is closed on my
own measurements, five cold reloads and five round trips produce
byte-identical DOM, and the rating and page keys now behave exactly as
Stash's do on the user's real 0.31.1 instance rather than only on a
fixture. What would embarrass the author first is the phone: at 390 the
performer's name is clipped to 104px, so August Ames reads **"Augus…"**
with no `title` to recover it, while four secondary icon buttons each
keep a full 44px on the same line, and the theme's own version of the
page gives that name the full 301px and does not truncate. Second is
that Edit followed by Cancel still strands the user on Stash's page with
no return control and no navigation that brings the owned page back,
which is now a divergence from the tag and group pages rather than a
shared cost, because those two ship `useReturnFromEdit` and this one
does not.

---

## 2. Re-verification of round 1

Twelve findings and the cross-lane note, by round 1's own numbers.
"My number" is my own measurement, not the fix lane's claim.

| R1 | Finding | Status | What I measured |
|---|---|---|---|
| F1 | "RANKING 493 of 492" on every unranked performer | **closed** | 775, 513 and 1358 draw no Ranking cell at all. 257 reads `RANKING 15 of 492`, 265 `RANKING 98 of 492`. 775's standing row is `SCENES 0` alone, 1358's is `SCENES 6` and `ACTIVE 2011 to now` |
| F2 | `r`, `e` and `f` do nothing | **closed** | On :9998, real keys on 257: `r` `3` fires one `PerformerUpdate {id:257, rating100:60}`; `r` `0` sends `rating100:null`; `r` `5` sends 100; `r`, 1.8s of nothing, then `4` fires nothing (the window expires); `f` fires `PerformerUpdate {id:257, favorite:false}`; `e` hands over to `.detail-header.edit` with 51 inputs. Exactly one mutation per press, all refused by the guard. This is the confirming run on the user's own Stash that the keybinds lane left for the overseer |
| F3 | Read-out grid ragged, balance formula wrong | **closed** | 257 at 1600 draws rows of 5, 5, 1, 1, 2, 1 and every row fills its plate. 513 draws one full-width row for its single tile. 775 draws no plate. At 1440 / 968 / 807 / 600 / 390 on 257, 513, 775 and 1358 no row is short and nothing overflows horizontally |
| F4 | performerSource left floating | **closed** | `#psrc-find-btn` is `position: static`, `z-index: auto`, class `psrc-wrap` with no `psrc-float`, parent `.refract-pr-action-ext.details-edit`. Inline at 1600, 1440, 968, 807, 600 and 390, and its buttons take the 44px floor at 807 and below. Route map section 5 item 9 describes what I measured |
| F5 | Advanced Rating criterion tags read as strings | **closed** | 257 renders 8 meters (`ASS 5 of 5` fill 100% through `TECHNIQUE 4 of 5` fill 80%, `is-full` on the fives, `aria-hidden` on every track) and 9 plain chips |
| F6 | Escape does not close the delete confirmation | **closed** | Click Delete on 257: one `.modal.show` reading "Delete August Ames?". Escape: zero modals, page intact, zero errors |
| F7 | Sparse performer gets 575px of nothing | **closed** | 775's band is 396.1 (was 574.6), card 240 x 359, `.refract-pr-fill` carries no `data-shot` so the silhouette is gone, no read-out plate, and the empty-state line is present. Patched page for the same performer: 442 |
| F8 | Details clamped to six lines with no way out | **closed** | A `More` control at [425.5, 963.3, 41.3, 21.9], `aria-expanded="false"`. Click: clamp `6` becomes `none`, clientHeight 126 becomes 945, label becomes `Less`, `aria-expanded="true"`. Click again: back to 6 / 126 / `More`. 44 x 44 at 390 |
| F9 | Leaving the owned page is one-way | **partly closed, see N2** | The `stash` half is closed: More actions renders `Back to Refract's page` (`button.refract-pr-more`, 140 x 22 at 1600, 44 tall at 390); clicking it restores the owned page on the same route; a tab click after the hand-over restores it (`/performers/265/galleries`, `owned: true`); navigating to another performer restores it. The `edit` half is not, and now diverges from the sibling owned pages |
| F10 | Alias disclosure under the touch floor at 390 | **closed** | 1358 at 390: the disclosure is not in the under-44 list, reads `Show all 12`, carries `aria-expanded`, 12.25 / 600 |
| F11 | Contrast moves with the portrait | **closed** | My own pixel measurement on 257 at 1600 (modal ground inside each element's box, the element's own colour composited on it) agrees with the lane's "after" column to within 0.2 everywhere: name 12.92, standing label **5.29**, standing value 11.34, standing tail 5.77, alias chip 14.32, Edit 6.02, Delete 8.12, tile label 6.15, tile value 15.56, Stash ID pill 6.34, details 16.36, meter label 6.21, meter value 7.25, More control 7.34. Light on the same performer: everything at or above 6.49, worst the standing tail |
| F11 note | Active tab 3.45:1 in light | **closed elsewhere** | Measures 9.99:1 now: `--accent-ink` resolves to `color-mix(in srgb, var(--accent) 55%, #000)` = 81,28,129 on a 245,236,252 ground. The light-contrast lane's fix has landed |
| F12 type | Nine size/weight pairs in the band | **closed** | Six in the band on 257 (28/600, 21/600, 14/400, 12.25/600, 11.2/500, 10.08/600 uppercase) plus the shared meter's 11.2/600, which is the lane's own honest seventh |
| F12 sid hover | Stash ID pill has no hover state | **still open, N7** | Rest and real-pointer hover are identical: `rgba(255,255,255,0.04)` fill, accent ink, `rgba(255,255,255,0.12)` rim, `text-decoration-line: none` in both |
| F12 lite | Lite mode undefined on this surface | **still open, N5** | `.refract-pr-blur` still computes `blur(52px) saturate(1.18)` on a 1899 x 1279 element with `refract-lite` on |
| F12 kg | `52 kg` without the imperial half | not a defect, documented in `format.ts` | Confirmed against Stash's own panel, which reads `52 kg115 lb` |
| F12 focus | 0 x 0 focus stop inside Stash's `GridCard` | **still open** | Tab stop 20 on 265 lands on a 0 x 0 anchor inside the header card. Stash's card, so it is the grid's too |
| Cross-lane | `createRadialGradient` non-finite with the WebGL scene grid | **not reproduced** | With `refract.webglSceneGrid` and `refract.webglEntityGrids` both on: Scenes (1 canvas) to Galleries (0) to Scenes (1) to Appears With (0), owned throughout, zero errors |

Tally: **twelve closed, one partly closed, three still open** (all three
were round 1's own "smaller things"), one cross-lane finding not
reproduced.

---

## 3. New findings, ranked by how often a user would hit them

### N1. The performer's name is clipped at phone width, and the theme's own page does not clip it

**Steps.** 390 x 844, dark or light, `/performers/257`. Read the name.

**What happened.** `.refract-pr-name` measures 104px wide against a
`scrollWidth` of 168, so it renders `Augus…`. The element carries no
`title`, so the full name is unreachable by hover or by long press. In
the same 301px title row, four icon buttons (favourite, and three
external-link buttons) each take a full 44 x 44 at x 159, 207, 254 and
302. 1358 does the same thing: `Cherry Kiss` at `scrollWidth` 144 into a
104px box, so `Cherry…`.

**Against the theme's version.** Switch off, same performer, same width:
the name element is 301 x 44, `scrollWidth` 301, `truncated: false`. So
the owned page takes 197px of the name's room and gives it to four
secondary controls.

**Where it bites.** 390 only. At 600 the title row is 511 wide and the
name renders at its natural 167.6; at 807 and above there is no
contest. Any name longer than about seven characters at 28px truncates
at 390, which on this library is most of them.

**What should happen.** The name is the subject of the page (P1) and the
one thing that identifies it. At phone width the icon row wraps under
the name, or the name takes the row and the icons take the next one, or
the name steps down the ladder. Not: the identifier yields to four
optional links.

**Rule.** P1 (the image, and here the subject, is the subject), 6.4's
budget rule read the other way round (the composition gives free text a
budget; it must not give the *identifier* less budget than the
decoration beside it), and the review template's rule that every
difference from the theme's version is a documented decision or a
finding. The build log does not mention it.

**Fix.** Design for the narrow title row, then build.

---

### N2. Edit then Cancel strands the user, and the two sibling owned pages do not

**Steps.** 1600 x 1000, dark, `/performers/265`. Click **Edit** (or
press `e`). Click Stash's **Cancel**. Then click a tab.

**What happened.**

| Step | body class | header | return control |
|---|---|---|---|
| Owned page | `refract-owned-performer` | no `.detail-header` | none needed |
| After Edit | gone | `.detail-header.edit`, 46 inputs | none |
| After Cancel | still gone | `.detail-header`, view mode | **none** |
| Then Images tab | still gone | `.detail-header` | **none** |

Escape does not help either: pressed in `stash` mode it leaves
`owned: false`.

**Why.** `PerformerRoute.tsx:165` ends `stash` mode on a `tabKey`
change and `:159` ends any mode on a `performer.id` change, but `edit`
survives both by design, and the comment says so: "Stash's form holds
unsaved input and snapping back would discard it". That reasoning is
sound **while the form is up**. After Cancel there is no unsaved input
left to protect, and the page has no way of knowing the form closed
because it never looks.

**It can look.** `pages-tag/src/tag/useHandBack.ts` is exactly this
signal, written to be copied verbatim, and its own header comment says
so: "the performer page carries the same fault for its More actions
door and takes the same cure". The performer-fixes lane solved the More
actions door a different way and did not take the file, so the tag and
group pages now have two returns (`useReturnFromEdit` on the class
leaving, `useEscapeToReturn` on Escape) and the performer page has one,
on a different door.

**What should happen.** One answer across the three owned pages. Stash
adds `edit` to `.detail-header`'s class list exactly while its form is
open and takes it off on both Cancel and Save, so "the form closed" is
one class removal away and needs no cooperation from Stash.

**Frequency.** Every user who opens the edit form and changes their
mind, on a page whose Edit button is the first control in the action row
and is also bound to `e`.

**Rule.** P6 (reachable beats visible; the owned page becomes
unreachable without a navigation nobody signposts), and consistency
across three surfaces that ship in one release.

**Fix.** Build. Either copy `useHandBack.ts` into `pages/src/performer/`
and wire `useReturnFromEdit(mode === "edit", takeBack)`, or say in the
switch's help text that edit is one way, which it currently does not.

---

### N3. The criterion meters put every value nearer the next label than its own

**Steps.** 1600 x 1000, either mode, `/performers/257`. Read the meter
row.

**What happened.** Measured, in pixels, label right edge to value left
edge (its own cell) against value right edge to the next cell's label:

| Cell | Gap to its own value | Gap to the next label |
|---|---|---|
| Ass 5 of 5 | **80** | 10 |
| Body Overall 5 of 5 | 14 | 11 |
| Breasts 5 of 5 | **51** | 11 |
| Energy & Presence 5 of 5 | 6 | 10 |
| Face 5 of 5 | **72** | 11 |
| Genitals 4 of 5 | **47** | 11 |
| Sluttiness 5 of 5 | **35** | 10 |
| Technique 4 of 5 | **35** | (last) |

Each cell is a fixed 132px with the label left and the value right, so
the gap inside a cell is a function of the label's length and the gap
between cells is constant. On six of the eight cells the value is
further from the label it belongs to than from the label it does not.
Reading the row left to right gives "Ass", then a gap, then
"5 of 5 Body Overall" as one unit.

**What should happen.** Proximity has to encode the pairing, or a rule
has to. Stack the value under its label, or tighten the intra-cell gap
below the inter-cell one, or put a divider between cells.

**Rule.** 6.7 (a row of chips is audited by scanning the rendered ink,
not the box model) and P3: a score rendered as data has to read as one
datum.

**Where it belongs.** The recipe is the theme's shared
`.refract-ph-cats` in `08_misc_mid.css`, deliberately reused rather than
forked (build log F5), so the fix lands there and reaches the patched
band too. Recorded here because this is where it renders eight wide.

**Fix.** Design, then a rule in `08_misc_mid.css`.

---

### N4. An uncaught ResizeObserver error that only the owned page produces

**Steps.** 1600 x 1000, dark, `/performers/1358`. Wait six seconds.
Read the console.

**What happened.** `ResizeObserver loop completed with undelivered
notifications.` reaches `window.onerror` once on load. With
`refract.ownPerformerPage` seeded `0`, same performer, same wait: zero
errors. It also fires on 257 at every resize step (968, 807, 600, 390),
and twice by the end of a width sweep.

**Why, on the evidence.** It appears on the performer whose alias row
clips and on the widths where 257's clipping flips, and not on 265, 513
or 775. `AliasChips.tsx:34-37` observes the alias list with a
`ResizeObserver` whose callback calls `setClipped`, and the state it
sets changes the box being observed, which is the classic shape of this
warning.

**What should happen.** No page should put an uncaught error in the
console on a plain load. It is cosmetically harmless (Chrome fires the
event rather than throwing, and nothing breaks) but it is the first
thing anyone debugging this page will see, and round 1's stability pass
recorded "zero console errors" as a property of this surface.

**Rule.** 10.3's stability bar, and the practical one: an error the
theme prints is an error the theme owns.

**Fix.** Build. Guard the setter (`if (next === clipped) return`) or
defer the measure a frame.

---

### N5. Lite mode leaves the surface's single most expensive effect in place

**Steps.** Seed `refract.liteMode = "1"`, 1600 x 1000, `/performers/257`.

**What happened.** `body.refract-lite` is on, `backdrop-filter`
expressions inside the band drop from eight to four and animations under
`#performer-page` from 69 to 40, so lite is no longer inert here. But
`.refract-pr-blur` still computes `blur(52px) saturate(1.18)` on a
**1899 x 1279** element, which is the largest single raster on the page
and the whole reason lite exists.

**For contrast, `prefers-reduced-transparency` handles it correctly**:
the same element computes `filter: none` and `opacity: 0.35`. So the
correct degraded value already exists in the stylesheet and lite does
not reach for it.

**Rule.** P5 (every effect has a defined behaviour in five conditions;
"it disappears" is a valid answer, "nobody checked" is not) and 6.21's
own promise for the setting, which is named for what the user wants.

**Fix.** Build, one rule: give `body.refract-lite .refract-pr-blur` the
reduced-transparency treatment.

**Frequency.** Every lite-mode user, on every performer page. Carried
forward from round 1's F12, where it was a note; it is a finding now
because lite demonstrably does other work on this surface, so the
omission is a gap rather than an absence.

---

### N6. Two page-owned controls miss the page's own 44px floor list

**Steps.** 807, 600 or 390, `/performers/257`. Measure every visible
control inside the band.

**What happened.** At 390, 14 of 33 controls are under 44px tall. Twelve
of them belong to Stash's `PerformerCard`, to Ascension or to the tag
chips' shared recipe. Two are this page's own markup and are the only
two the page draws itself:

| Control | Box at 390 | Box at 807 |
|---|---|---|
| `.refract-pr-sid-pill` ("stashdb.org", a link to StashDB) | 78.8 x **22** | 78.8 x **22** |
| `.refract-pr-tags a` (each tag chip, a link to the tag page) | 51.8 x **19.7** | 51.8 x **19.7** |

Everything else the page owns takes the floor exactly:
`.refract-pr-more` 44 x 44, `.refract-pr-edit` 44.2 x 44,
`.refract-pr-delete` 58.5 x 44, `.psrc-btn` 165.1 x 44, the tab links
44. So the floor list in `responsive.css` is real and these two are
simply not on it.

**Not a regression.** The theme's own page is worse at the same width
(its StashDB link is 58 x 16.6 and its `9 tags` toggle 32.1 x 17.8). It
is listed because the owned page has an explicit floor and two of its
own controls sit outside it.

**Rule.** 10.3's 44px touch floor.

**Fix.** Build, two selectors.

---

### N7. The Stash ID pill still has no hover state

Carried from round 1's F12 and unchanged, verified with a real pointer
move: fill, ink, rim and text decoration are byte-identical at rest and
on hover. It is a link that dresses as a chip and gives no feedback that
it is one. Same on the patched page. Design, then one rule.

---

### N8. The switch's help text still describes only half the bargain

`refract.js:3248` reads: "Refract draws the performer page instead of
restyling Stash's. Stash's own details collapse and blurred background
image stop applying here. Takes effect the next time you open a
performer." It does not say that Edit hands the page to Stash and does
not hand it back (N2), which round 1's F9 offered as the alternative to
building the return. Neither was done for the edit door. One sentence,
in the 6.21 voice, if N2 is not built.

---

## 4. What passed

Do not re-verify these.

**Stability.** Five cold reloads of 257: identical every time (4,027
nodes under `#performer-page`, band 1546 x 1001.9, 15 tiles, 6 tabs, one
`.refract-pr-band`, one `#performer-page`, no `.detail-header`, no stray
body-level nodes, zero errors). Five client-side round trips through
the performers list to five different performers: owned every time,
node counts 629 / 3,245 / 269 / 898 / 4,027, no leftovers. Browser back
twice and forward once: correct route and correct ownership at every
stop.

**The keyboard, end to end, on the user's own Stash.** `r` plus each of
`0`, `1`, `3`, `5`; the expired window; `f`; `e`; `c` and `m` for tabs;
`,` correctly inert. Exactly one mutation per press, every one refused
by the guard, and the edit hand-over leaves Stash's own binding in
charge afterwards.

**Tabs.** All six mount and keep Stash's toolbar, sidebar, saved
filters, page size, display mode and pagination. Scenes to Galleries to
Images to Groups to Appears With and back to Scenes: URL correct at
every step, `owned: true` at every step, zero errors.

**Selection mode inside a tab panel.** Hovering a scene card reveals its
checkbox (opacity 0.97, 18 x 18); clicking it selects the card; the page
stays owned and throws nothing.

**Widths.** 1600 / 1440 / 968 / 807 / 600 / 390, on 257, 513, 775 and
1358: **no horizontal overflow at any step**, no short read-out row at
any step, the injected performerSource controls inline at every step.
The read-out is 5-wide at 1600 and 1440, 3-wide at 968, 2-wide at 807
and below.

**Focus.** A `2px solid` accent outline on every control the page owns,
matched by `:focus-visible` after a real Tab: the return control, Edit,
Delete, the injected plugin buttons, the Stash ID pill, each tag chip
and each tab link. The `.refract-pr-more` class (the Details disclosure
and the return control share it) also carries the house 2px accent
shadow ring.

**Hover, with a real pointer.** Edit (ink to `--text`), Delete (rim 0.4
to 0.6), the return and Details controls (underline), tag chips (ink
and rim to accent), the idle tab (fill to 0.08), and the card flip tab
(opacity 0 to 1, then a click renders the dossier back).

**Light mode**, genuinely on rather than class-toggled: every element on
257 at or above 6.49:1, worst the standing tail.

**Reduced motion**: animations under `#performer-page` drop from 69 to
1. **Reduced transparency**: the band blur becomes `filter: none` with
`opacity: 0.35`.

**The customiser reaches the header card.** Seeding `pcHideStats`,
`pcHideTier` and `pcHideName` renders the card with no stat strip, no
tier ribbon and no name banner. The argument for the whole design still
holds.

**Field inventory against Stash's own panel on 257**, compared side by
side: gender, age (as `AGE AT DEATH`), death date, country, ethnicity,
hair, eyes, height, weight, measurements, breast type, tattoos,
piercings, Stash IDs, details, tags and Ascension's custom fields are
all present. Career length is the standing row's `ACTIVE 2013 to 2017`.
Nothing Stash draws is missing.

**Route map section 5 item 9**, as written: the action row ends in a
`display: contents` host carrying `.details-edit`, and performerSource's
two controls land inside it, before Delete, at every width.

**Zero-count destinations (the ledger's T6 ruling, for this page).** All
six tabs render on 775, where every count is zero, exactly as Stash's
page does. The performer page needs no change under that ruling.

---

## 5. Environment, not findings

- **`g` (the Galleries tab key) fires on neither page.** Traced with a
  Mousetrap wrapper on 257, which has a Galleries tab: our `g` is bound
  at t+1218ms and never bound over, but the keypress fires no callback
  (`__fired: []`) and the route does not change. Stash itself binds nine
  `g <letter>` navigation sequences (`g s`, `g i`, `g v`, `g k`, `g l`,
  `g p`, `g u`, `g t`, `g z`) on this instance, and Mousetrap swallows
  the bare `g` in favour of the pending sequence. **It is dead with the
  switch off too**, so it is Stash's own conflict. Worth correcting in
  `docs/briefs/rating-keybinds/BUILD_LOG.md`, which attributes the
  no-op to the fixture having no galleries tab.
- **The claim wrapper's bind churn settles.** SceneList and PagedList
  bind and unbind `e` and `f` repeatedly while the first tab renders and
  the claim wrapper rebinds after each; the last event is at t+2.6s and
  the total is 232 events with the switch on against 233 with it off.
  Not a runaway.
- **The "Edit Tags" tab does not change the URL.** It activates and its
  panel renders, but the route stays on the previous tab. It is a
  third-party tab, not one of the five the page owns.
- **The fixed pagination capsule overlaps the Details paragraph.**
  `.pagination-footer` sits at [685, 923, 229, 56] against the details
  body at [426, 830, 634, 126]. It belongs to the Scenes list below and
  is the 6.18 floating capsule doing what it does on every list page.
- **stash-tv's `ConfigurePlugin`** is the "swallowed: 1" on every run,
  as the ledger records.

---

## 6. For the ledger

Two rows want editing rather than a fix:

- **"Performer page More actions door"** can be closed. The lane did not
  take `useHandBack`, but the door it names is fixed and measured above:
  a return control, an end on the next tab click, and an end on the next
  performer. What is still open is the **edit** door, which is a
  different row (N2 above), and the reason to take `useHandBack` is now
  that door and the divergence from the tag and group pages, not this
  one.
- **"Performer page card shows four dashes when every stat is empty"**
  is not quite what happens. On 513 the card reads
  `RATING - AGE - O COUNT - SCENES 124`: one dash per empty stat beside
  a real count, three here. On 775, where every stat is empty, the strip
  is not drawn at all. The row should say "one dash per empty stat
  beside the ones that have values".

And one new row:

- **The owned pages disagree about how a hand-over ends.** The tag and
  group pages return from edit on `.detail-header.edit` leaving and from
  their More actions door on Escape; the performer page returns from
  More actions on a control and a navigation, and never returns from
  edit. Three surfaces, three contracts, one release. Decide one.

---

## 7. What I could not exercise, and why

- **Male-only read-outs** (penis length, circumcised). This library
  holds no male performers by policy; the gate reads correctly in
  `Readout.tsx` and was not rendered.
- **Rating systems other than stars.** This Stash is on stars, so the
  decimal path through `useRatingKeybinds` (the `` ` `` clear, the
  two-digit form, the `0` `0` special case) was verified only in the
  keybinds lane's own fixture, not here.
- **A save, a real delete, a real merge or a Stash-Box submission.** The
  guard refuses every mutation, so those dialogs were confirmed to open
  and not to complete.
- **The capability stand-down.** `useCapability`'s three-second retry and
  its warning path need a Stash missing one of the eleven required
  components; every run here had all of them.
- **Seven of the eight accents.** The user's instance is on purple and
  the three stylesheets carry no hue, so the other seven are inferred
  from the token resolution rather than seen. Light mode was measured
  genuinely on, in purple.
- **A Stash without the plugins.** Every measurement is against the
  user's live set (Ascension, Advanced Rating, performerSource, the tag
  editor). N3 and the Ascension extension slot are both
  plugin-conditional.
- **A real touch device.** The 44px floor in N6 is geometry measured at
  807, 600 and 390.
- **`prefers-reduced-motion` and `prefers-reduced-transparency`
  together.** Each was emulated on its own; setting both features in one
  `Emulation.setEmulatedMedia` call still leaves one inert in this rig.
