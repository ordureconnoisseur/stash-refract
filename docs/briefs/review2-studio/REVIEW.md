# Owned studio page: review, round 2

Reviewer lane `review2-studio`. Nothing in the repo was changed but this
file; nothing was deployed; nothing was written to either database. The
write guard was on for every run on both servers and every mutation it
caught is listed below.

## Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998` |
| Stash B | a throwaway develop build at `http://localhost:9992`, no auth proxy, disposable database, `StudioPage` IS a patch point there |
| Build measured | `C:\Users\ethork\.stash\plugins\refract\`, `refract.js` md5 `90cdcb881054`, `DEPLOYED_FROM.txt` ends `FULL TREE 8f08057 entity-pages 2026-09-07 01:03` |
| Same tree on B | verified file by file with `\r` stripped from both sides: `refract.js`, `pages-studio/dist/*`, `css/07_scene_details.css`, `css/18_entity_pages.css`, `css/14_light.css` all identical |
| Probe | private copy of `probe.js` + `stamped.sh` on port 9245, `PROBE_LANE=review2-studio` |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`, one seed (`pre-ownStudioPage-on.js` or `-off.js`), then any extra |
| Probe additions | `PROBE_HOVER=<selector>` (real pointer through `Input.dispatchMouseEvent`) and `PROBE_MEDIA=<feature>=<value>` (`Emulation.setEmulatedMedia`) were added to my copy again, because the shared `tools/measure/probe.js` still does not carry them. That is an open ledger row and it is still true. |
| Studios on A | 464 Brazzers (21 children, 12 own), 458 TeamSkeet (73 children, 0 own), 505 Anal Vids (39 children, 1 alias), 756 1By-Day (a parent), 49 Lez Poo (a one-line description), 50 SG-Video (sparse), 347 OnlyFans (o count 55, no mark), 1839 lilijunex (o count and a Stash ID), 515 ManyVids (64 own against 1,655 across 52 sites) |
| Studios on B | 1 Meridian Pictures (22 children, 2 aliases), 23 Ferrule Group (20 children, no own content, lands on childstudios), 30 Ferrule Site 07 (nothing at all), 46 SG-Reels (sparse), 47 One By Day (2 tags, 2 aliases, a description longer than the clamp) |

**The servers hold no preview key.** After every run, `{ configuration { ui } }`
on A holds 53 `refract.*` keys and not one of them is an `own*Page`, a
`webgl*` or `studioPageDevMount`; on B the `refract` object is empty. The
round-1 note about `refract.ownStudioPage = '1'` sitting on A's server no
longer applies, and nothing here put one back. The guard swallowed one
`ConfigurePlugin` from stash-tv per load on A, one `configureUISetting`
per load on B, and the four mutations named in section 4.

---

## 1. Verdict

Every one of round 1's ten findings is closed on the deployed build, most
of them re-measured to within a hundredth of the fix lane's own numbers,
and the page now works through both doors: the details-panel door on the
user's v0.31.1 and the `StudioPage` override on a develop build, with one
console line naming the door that opened and no second mount either way.
On that evidence this switch is safe to offer as the default rather than
a preview: five cold loads are byte-identical at 1,190 nodes, all 29
controls carry the house ring, in-app navigation, the edit hand-off, the
scope control, the keybinds and every guarded write behave, and no run on
either server produced a single console error. What would embarrass the
author first is the action row: the bundle's own exception list, whose
comment says "Nothing goes in here on suspicion, each entry was measured
losing", is itself losing in dark on two of its three buttons, so Auto
tag ships a 14px `backdrop-filter` on every studio page in direct breach
of 6.5 and the row is one design in light and another in dark; second is
the description, which the studio page clamps to six lines with no way to
read the rest, alone among the five owned pages and against 6.4's plain
words.

---

## 2. Re-verification of round 1

Round-1 review: `docs/briefs/owned-studio/REVIEW.md`. Fix lane:
`docs/briefs/studio-fixes/BUILD_LOG.md`. My own numbers, taken on the
deployed build, not the lane's dev plugin.

| Round 1 | Status | What I measured |
|---|---|---|
| **F1** switch inert on every released Stash | **Closed** | On A with the switch on: `body.refract-owned-studio` true, one `.refract-sr`, one `.refract-sr-host`, Stash's header `display: none`, zero `.detail-item`, and two info lines, `owns /studios/464` and `mounted through StudioDetailsPanel, because StudioPage is not a patch point on this Stash`. No warning. On B: `StudioPage` present in the registry, `srIsRoot` true (`#studio-page.refract-sr`), **zero** hosts, and the single line `mounted through StudioPage`. Exactly one door per Stash, and the line names the one that opened. `refract.studioPageDevMount` appears nowhere in the deployed `refract.js` or `refract-studio.js`. The settings row now reads "Studio page" with help that describes what actually happens; the false promise is gone. |
| **F2** scope control inert on Subsidiary Studios | **Closed** | A, `/studios/464`: `.refract-sr-scope` 1, `#showSubContent` present, `body.refract-sr-has-scope` true. A, `/studios/464/childstudios`: scope 0, no `#showSubContent`, body class false. A, `/studios/458` (lands on childstudios): scope 0. B, `/studios/23` (lands on childstudios): scope 0. The working case still works: on 464's Scenes tab, "With all 21 sites" moves `aria-pressed`, `data-scope` to `all`, Stash's switch to checked, the counts from Scenes 12 / Performers 6 to Scenes 980 / Performers 214 and the pane from 12 cards to 40; clicking back restores all five. Zero errors on both legs. |
| **F3** kin cells and "Part of" were full page loads | **Closed** | A, 464: a marker written to `window` before the click survives it. `/studios/464/scenes` to `/studios/4/scenes`, name Brazzers to Brazzers Exxtra, kin 12 to 0, marker intact. A, 756: "Part of" to `/studios/470/childstudios`, kin 0 to 12, marker intact. Browser back and forward both work in app and rebuild the band correctly. Zero errors. |
| **F4** tab strip 15.7px left of the content edge | **Closed, and at every width** | A, 464, first tab x against the band's content edge, switch on and switch off, computed `padding` `2.8px 2.8px 2.8px 18.5px` and `scroll-padding-inline: 18.5px` throughout: 1600 45.5/45.5, 1440 45.5/45.5, 968 45.5/45.5, 807 45.5/45.5, 600 45.5/45.5, 390 45.5/45.5. `scrollLeft` 0 at every step, no horizontal overflow, zero errors. Delta 0, on and off, at all six. I also checked the case the lane could not have: where the theme's zero-count rule hides the leading tabs (458 at 1600 and at 390, and B's studio 23), the first tab in the DOM measures x=0 because it is `display: none`, and the first **visible** tab still lands at 45.5. On B, where the strip is the page's own, `.studio-tabs > .nav-tabs` computes the same padding and the first tab is at 45.5 against band rows at 45.5, so the corrective rule the bundle deleted is genuinely covered by the theme's. |
| **F5** empty read-out plate drawn as a 224 x 2 hairline | **Closed** | A: 49 plate 0, 50 plate 0, 347 plate 1 with 1 tile ("O count") at `[45.5, 153.3, 224, 55.2]`, 1839 plate 1 with 2 tiles ("O count", "Stash IDs"). B: 30 plate 1 with 1 tile ("Part of"), 46 plate 0. The hairline is gone and the populated cases are unchanged. |
| **F6** light plus yellow, active tab label 2.89:1 | **Closed, all eight accents** | Rendered pixels, mode and accent both pinned through the prescript, ground = modal colour inside the tab's own box, ink = computed colour composited over it. green 7.55, orange 7.95, teal 8.25, pink 9.25, red 9.46, yellow 9.56, blue 9.89, purple 10.03. All eight clear 4.5; worst case green. That is the fix lane's table to within 0.05 on every preset. |
| **F7** three controls under the 44px floor at 390 | **Closed** | Hit heights taken by walking `elementsFromPoint` out from each control's centre. A, 464 at 390: Stash ID pill 45 (box 73.1 x 20), network disclosure 44 (box 54.3 x 16.8), each rating star 44 (box now 17.5 x 44). At 1600 the same three read 20, 17 and 21, which is the floor being a narrow-step rule. The element answering just past either edge of each enlarged area is a container (`refract-sr-tile`, `refract-sr-head`, `refract-sr-band`), never another control, so nothing steals a neighbour's click. |
| **F8** eyebrow at two weights, eight size/weight pairs | **Closed on 464, reopened on a studio with aliases** | A, 464 at 1600 and at 390: 7 pairs, and `.refract-sr-kin-name` now sits with the scope, tile and network labels at 10.08/600/0.8064px. But 505, which has one alias, measures **8**: `.refract-sr-alias-chip` is 11.20/500 beside `.refract-sr-kin-more` at 11.20/600. The lane measured 464, 600 and 390, and 464 has no aliases. See finding 2. |
| **F9** collapse chevron dropped | **Closed by ruling** | `DESIGN_SYSTEM.md` section 8 now carries it: the subtraction is extended to every owned page, with the reason (those pages render no `.detail-group`, so the toggle would control nothing) and a user confirmation dated 2026-09-07. The review asked for section 8 or a `HIDDEN_INVENTORY` row; section 8 is the answer given. It does not name the 38.9px the review measured, which is the one thing I would still add. |
| **F10** four minors | **Two closed by ruling, two unchanged, all out of the lane's brief** | The network eyebrow still reads "The network, by what each site holds". The scope segments still match only at 1600: 154/154 at 1600, 133.3/158.8 at 390. Nine elements in the band still carry a non-zero transition under `prefers-reduced-motion: reduce`, and they are the same nine: Stash's `.btn` and the three `minimal` dropdown toggles with their glyphs. The bundle's own four selectors are covered, measured as 26 transitioning elements without the media query and 9 with it. "Stash IDs" is still plural over a single pill. |

**Tally: ten of ten closed.** One (F8) is closed for the entity the lane
measured and open on a class of entity it did not, which I have raised as
a new finding rather than a reopening, because the element involved is
not the one the fix touched.

---

## 3. New findings, ranked by how often a user would hit them

### N1. The action row's own ground rule loses in dark, and Auto tag ships a backdrop blur

**Steps.** `/studios/464`, owned page on, 1600x1000, dark. Read the three
buttons in `.refract-sr-action-row`.

**What happened.**

| Button | class | computed `background-color` | computed `background-image` | computed `backdrop-filter` |
|---|---|---|---|---|
| Edit | `btn btn-primary refract-sr-edit` | `rgba(168, 85, 247, 0.12)` | `none` | `none` |
| Auto tag | `btn btn-secondary` | `rgba(255, 255, 255, 0.06)` | `none` | **`blur(14px)`** |
| Delete | `btn refract-sr-delete` | `rgba(0, 0, 0, 0.45)` | `linear-gradient(0deg, rgba(239,68,68,0.14), rgba(239,68,68,0.14)), none` | `none` |

Delete is wearing the bundle's rule. Edit and Auto tag are not: they carry
`--accent-tint` and `--glass-bg` straight from the theme, and Auto tag
carries `--glass-blur-md` with it.

**Why, measured on the live page rather than read.** I walked all 17
stylesheets (0 unreadable, 11,228 rules) and collected every rule that
sets a background or a backdrop filter and matches one of the three
buttons. The winners are in `refract/css`:

- `body.stash-liquid-glass .details-edit .btn.btn-secondary` (0,4,1),
  `background: var(--glass-bg) !important` plus
  `backdrop-filter: var(--glass-blur-md)` (`08_misc_mid.css:1356`)
- `body.stash-liquid-glass .details-edit .btn.btn-primary` (0,4,1),
  `background: var(--accent-tint) !important` (`08_misc_mid.css:1373`)

against the bundle's

- `body.stash-liquid-glass .refract-sr-action-row .btn-primary,
  body.stash-liquid-glass .refract-sr-action-row .btn-secondary` (0,3,1),
  `background: linear-gradient(0deg, var(--accent-tint), var(--accent-tint)), rgba(0, 0, 0, 0.45) !important`
  (`pages-studio/src/styles/cascade.css`)

Both are `!important`, so specificity decides and 08 wins by one class.
`refract-studio.css` loading last does not help. The class that loses it
is `details-edit`, which `ActionBar.tsx` puts on the row on purpose so
Stash's own row layout applies; it also opts the row into Stash's own
button recipes. Delete survives only because
`.refract-sr-action-row .btn.refract-sr-delete` happens to be (0,4,1) and
08 has no `.details-edit .btn.btn-danger` match for it.

**In light the same rule wins**, because
`body.stash-liquid-glass.refract-light .refract-sr-action-row .btn-primary`
is (0,4,1) and ties 08 while loading later: all three buttons measure
`rgba(255, 255, 255, 0.72)`. So the row's ground is the bundle's design in
light and the theme's in dark, from one pair of rules that was meant to
be mode-symmetric.

**What should happen.** The exception list should win where it says it
wins. One class deeper on the dark arm (`.refract-sr-action-row .btn.btn-primary`,
`.btn.btn-secondary`) ties 08 and then wins on order, and the same arm
should clear the inherited `backdrop-filter`.

**Rule.** 6.5, "Deliberately no backdrop-filter... blur is for the few
large surfaces, never for the many small ones", which the bundle's own
comment quotes back at itself. And 10.3, "the computed style matches the
intent, not just that the rule shipped", which is exactly what F4 was
about; this is the same fault one file along, in the file whose header
says every entry in it was measured losing.

**Contrast is not the casualty**, and I checked rather than assumed.
Rendered pixels, ground = modal colour inside each button's own box:
dark on 464 Edit 6.70, Auto tag 15.03, Delete 6.54; dark on 1839 (a warm
2.7:1 mark) Edit 6.64, Auto tag 14.97, Delete 6.48; light on 464 Edit
10.19, Auto tag 14.95, Delete 7.76. So the half-black base the comment
was written for is not needed on these two studios. The cost is the
stray compositor layer, the two modes disagreeing, and a rule that
believes it shipped.

**Frequency.** Every studio page, every load, in dark. 2,401 of 2,401
here.

**Fix.** Build, two selectors in `cascade.css` plus one
`backdrop-filter: none`.

---

### N2. Eight size and weight pairs on any studio that has an alias

**Steps.** `/studios/505` (Anal Vids, one alias "AnalVids"), 1600x1000,
dark. Every text leaf inside `.refract-sr`, grouped by size, weight and
tracking.

**What happened.** 8 pairs, against 7 on 464:

| size / weight / tracking | who |
|---|---|
| 28.00 / 600 / 0.56px | `refract-sr-name` |
| 17.50 / 600 / normal | `refract-sr-scope-value` |
| 12.88 / 400 / 0.07px | `refract-sr-kin-count` |
| 12.25 / 600 / normal | `btn` |
| 12.25 / 400 / normal | `btn` |
| **11.20 / 600 / normal** | `refract-sr-kin-more` |
| **11.20 / 500 / 0.07px** | `refract-sr-alias-chip` |
| 10.08 / 600 / 0.8064px | scope label, tile label, kin label, kin name |

Two weights at 11.2px, which is 3.5 rule 3's "three weights at the same
size is not [a hierarchy]" with one fewer weight, and eight pairs against
3.5 rule 2's six or seven.

**Whose it is.** `.refract-sr-alias-chip` is `--fs-sm` at 500
(`studio.css:321`), and the owned performer page's `.refract-pr-alias-chip`
is the same size and weight (`pages/src/styles/pages.css:394`), so this is
a house chip treatment rather than a studio-lane invention. The right
answer is probably to settle the chip's weight once across the owned
pages, not to special-case this band.

**Frequency.** 91 of 2,401 studios here carry aliases. 464, 600 and 390 on
464 are the three measurements the fix lane took, and 464 has none.

**Rule.** 3.5 rule 2 and rule 3.

**Fix.** Design, one weight.

---

### N3. On a network with no own content the wide scope is unreachable

**Steps.** `/studios/458` (TeamSkeet, 73 children, zero own scenes,
images, galleries and performers), 1600x1000, dark, switch on and switch
off.

**What happened.** Stash opens it on `childstudios`. The scope control is
correctly not drawn there (F2's fix). The other five tabs exist in the
DOM but measure 0 x 0: `18_entity_pages.css:115` hides every countless
tab once any tab has a badge, and on this studio the only badge is on
Subsidiary Studios. So there is no tab to move to, no `#showSubContent`
anywhere on the page, and nothing on the page states the 1,139 scenes
those 73 sites hold. Stash's stock page renders all six tabs and its
switch inside five of them, so on stock the user clicks Scenes, empty,
toggles the switch and sees 1,139.

**Not this lane's, and I checked.** With `refract.ownStudioPage = "0"` the
same page reads identically: same five tabs at 0 x 0, same single visible
tab at x 45.5, no scope proxy. The loss belongs to the theme's zero-count
tab rule and predates the owned page.

**Frequency.** 146 of this library's 221 network studios have no own
content. Round-1 F2 named the number and the fix removed the control that
lied about it; the reach it was lying about is still gone.

**What should happen.** A ruling, then one rule. Either the zero-count
hide spares a content tab while the studio has children at depth, or the
scope control is drawn on `childstudios` after all with the second
segment navigating to the Scenes tab in wide scope rather than pretending
to filter the list in place.

**Rule.** P6, "Nothing Stash could do before a redesign may become
impossible after it", and 10.3's line of the same name.

**Fix.** Design ruling first, then one CSS rule in `18_entity_pages.css`
or a small render change. It belongs in the ledger, not in this lane's
fix list, because the switch off has the same behaviour.

---

### N4. The network grid restates the Subsidiary Studios tab on the tab that lists them

**Steps.** `/studios/464/childstudios` and `/studios/458`, 1600x1000,
dark.

**What happened.** The band draws 12 ranked network cells with a
disclosure to 21, and immediately below it Stash's own list renders the
same 21 studios as cards. On 458 the same thing happens with 12 cells
above 73 cards, and it is what the user sees on first paint because that
is the tab Stash opens.

**What should happen.** The grid earns its place on a content tab, where
it is the only thing on the page that says what is underneath. On the tab
whose whole job is to list the children it is the same set twice, in two
orders, and the band is the copy the user did not ask for. Either the
grid stands down on `childstudios` the way the scope control now does, or
its ranking is folded into the tab and the band keeps the label and the
disclosure only.

**Rule.** 6.22 rule 1 in spirit and P7 in effect: the duplicate is
occupying the space above the list it duplicates.

**Frequency.** All 221 network studios on that tab, 146 of them on first
paint.

**Fix.** Design decision, then one render guard, the same shape as the one
`ScopeControl` already takes.

---

### N5. The wide scope prints a number the tab strip abbreviates

**Steps.** `/studios/515` (ManyVids, 64 own against 1,655 across 52
sites), 1600x1000, dark. Click "With all 52 sites".

**What happened.** The scope segment reads `With all 52 sites` /
`1,655 scenes`. The tab strip below it reads `Scenes1.7K`, `Performers93`,
`Subsidiary Studios52`. Same number, two vocabularies, about 90px apart.

**The fix is already written and not wired.** `format.ts` exports
`abbreviate(n, on)` with the comment "Stash's own abbreviation,
reproduced because `TabTitleCounter` takes the raw count and the flag, and
the scope control needs the same vocabulary as the tabs beside it". No
file in the bundle calls it: `ScopeControl` uses `num()`, and the tab
counter is Stash's own component taking the raw count and the flag. The
helper is dead code that names the defect.

**Frequency.** Two studios here (515 and 455) have a wide count over 1,000
with own content, so the two formats can sit side by side. Round 1 listed
this as something it could not exercise; this is the exercise.

**Rule.** 6.21, the interface's vocabulary is consistent, and 3.5 rule 1's
spirit for numbers.

**Fix.** Build, one call site, passing `ui.abbreviateCounters` into
`ScopeControl` the way `StudioTabs` already receives it.

---

### N6. Two chip recipes in one band

**Steps.** `/studios/47` on B (two tags, two aliases), 1600x1000, dark.

**What happened.** The alias chips are the band's own
`.refract-sr-alias-chip`: 24px tall, `rgba(255,255,255,0.05)` fill,
`0 10px` padding, pill radius, 11.2px/500. The tag chips are Stash's
`.tag-item.tag-link.badge.badge-secondary` wearing
`04_filters.css:1225`'s detail-pill recipe: 26.6px tall,
`rgba(255,255,255,0.08)` fill, `2.464px 7.84px` padding, pill radius,
11.2px/500. They sit in the same band, the aliases at y 175.1 and the
tags at y 468.7, and read as two attempts at the same object.

**Cause.** That block excludes the owned tag page with `:not(.refract-tr *)`
and nothing else, which is deliberate and documented in its own comment.
The owned group band is already on the ledger for this. The owned studio
band is in the same position and is not.

**Frequency.** Zero of 2,401 studios here carry tags, so nobody on this
library sees it; it took the develop fixture to render at all.

**Rule.** 6.7, and the existing ledger row for the group band.

**Fix.** Design ruling shared with the group lane, then one selector.
I have added the studio band to the ledger row rather than proposing a
fix here.

---

### N7. The description clamps to six lines with no way to read the rest

**Steps.** `/studios/47` on B, whose description is deliberately longer
than the clamp, 1600x1000, dark.

**What happened.** `.refract-sr-details-body` computes
`-webkit-line-clamp: 6`, `overflow: hidden`, line-height 21px, box 686.9
x 126. The remaining text is not reachable: there is no disclosure, no
title attribute, no scroll. `responsive.css:215` takes the clamp to 4
below 820, so a phone loses more. Stash's own `DetailItem` renders the
field whole.

**Alone among the five owned pages.** Every sibling clamps and every
sibling ships a way out: `pages/src/styles/pages.css` 688 clamps and 694
unsets, `pages-tag/src/styles/tag.css` 601 and 607, `pages-group/src/styles/group.css`
678 and 684, `pages-scene/src/styles/scene.css` 298 and 310, each driven
by a `More` / `Less` button in the matching component. `pages-studio` has
the clamp at `studio.css:594` and no `unset` rule and no button anywhere
in `pages-studio/src`.

**Rule.** 6.4, in its own words: "the composition gives them a budget
(line-clamp or max-height plus a disclosure to expand)... Clamp with a
visible affordance". And P6.

**Frequency here: zero.** 1 of 2,401 studios on A has a description and it
is 82 characters, one line, measured at 686.9 x 21 with the clamp
inactive. On any library where studio descriptions are filled in, this is
certain rather than likely. It is the highest-severity item in this list
and the lowest-frequency one on this machine, which is why it is here
rather than at the top.

**Fix.** Build, and it is a copy of `pages-group/src/group/Record.tsx`'s
disclosure with the class prefix changed.

---

### N8. The edit hand-off returns differently through the two doors

**Steps.** `/studios/1` on B (the `StudioPage` override), 1600x1000,
dark: click Edit, then Cancel. Then the same on `/studios/464` on A (the
details-panel door).

**What happened.** On A the round trip is clean: band gone,
`refract-owned-studio` dropped, Stash's header shown, 19 form inputs, then
Cancel restores the band, the scope control and all 12 kin cells,
`refract-owned-studio` back. On B, Cancel leaves Stash's own page in view
mode: `owned` false, `.refract-sr` 0, Stash's header `display: block`, six
tabs, and it stays that way until the next navigation. Zero errors on
both.

**Documented, not hidden.** `StudioPageOverride`'s own comment says
"Leaving edit (Save or Cancel) leaves Stash's page in view mode until the
next navigation. That is the accepted cost, and it is the same one the
performer lane documented." I am recording it because round 1 could not
open that door at all, because it is the door every future Stash will
use, and because the two doors giving different answers to the same click
is the sort of thing that reads as a bug in a report from a user who has
upgraded.

**Frequency.** Zero today, every studio page after the release that makes
`StudioPage` patchable.

**Fix.** Build if it is to be fixed; `useHandBack` in
`pages-tag/src/useHandBack.ts` is the signal the tag and group pages use
and is already on the ledger as a follow-up for the performer page.

---

## 4. What passed, so the fix lane does not re-verify it

**Determinism.** Five cold loads of `/studios/464` at 1600 dark returned
identical numbers: `.refract-sr-band` `[27, 76.8, 1546, 418.4]`, round 1's
number to the decimal, one `.refract-sr`, one
host, one scope control, one plate with one tile, 12 kin cells, 1,190
nodes under `#studio-page`, seven size and weight pairs, no horizontal
overflow, zero errors. No leaked roots, no second mount, no ordering
difference.

**Both doors, and only one at a time.** On A, `StudioPage` absent from the
registry, `StudioDetailsPanel` present, the panel door open, one host,
Stash's header hidden, zero `.detail-item`. On B, both names present, the
override holding the route, zero hosts, `#studio-page` carrying
`.refract-sr` itself. Exactly one info line naming the door on each. With
the switch off on either server, Stash's own page renders whole: A shows
its header, two detail items, the theme's own `.refract-scope` proxy and
`body.refract-has-scope`, at 1,144 nodes, which is round 1's number; B
shows its header and two detail items. No `[refract-studio]` line is
printed at all on either, and no errors.

**Focus and tab order.** 29 focusable controls in the band, measured with
focus emulation on and a real Tab pressed first. All 29 change on focus
and all 29 take the house ring `outline: solid 2px rgb(192,132,252)`,
and the favourite and organised buttons take
`box-shadow 0 0 0 2px rgba(168,85,247,0.15)` beside it. DOM order is favourite, organised, the three link dropdowns, the
five stars, the two scope segments, the Stash ID pill, the network
disclosure, twelve kin cells, then Edit, Auto tag, Delete. No traps. The
icon-only buttons carry `title` ("Add to favourites", "Mark as
organised").

**Keyboard.** `f` fires exactly one `StudioUpdate {id: "464", favorite: true}`.
`r` then `3` fires exactly one `StudioUpdate {id: "464", rating100: 60}`.
`e` opens Stash's edit form (`#studio-page .detail-header.edit` present,
band gone). `3` on its own does nothing, which is right. All writes were
swallowed and the band was intact afterwards.

**Guarded writes.** Across every run on A the guard swallowed exactly one
`ConfigurePlugin` from stash-tv per load, plus the two `StudioUpdate`s
above when the keybinds were pressed. On B it swallowed one
`configureUISetting` per load carrying the seeded key, which is the seed
being pushed and refused. Nothing reached either database, and both
servers read the same values afterwards.

**Scope, both hosts.** A, 464 scenes tab: 12 to 980 scenes, 6 to 214
performers, 12 to 40 cards, and back. B, studio 1 on the page's own tabs
where the state is the page's rather than Stash's: 4 to 88 scenes, 4 to 6
performers, 4 to 40 cards, and back, with no `#showSubContent` in the
document at all. Zero errors on every leg.

**The network disclosure.** 12 cells to 21 and back on A's 464, 12 to 22
and back on B's studio 1, `aria-expanded` following, label toggling
between "All 21 sites" and "Show the top 12".

**Edit on the shipping door.** Covered in N8: clean out and back on A.

**Flipping the switch mid-session.** On, then off and a navigation:
Stash's header returns with its two detail items, the owned class drops,
the host is removed. On again and a navigation: the band returns. After
both flips the document holds exactly one host, one root and one band, so
nothing leaks. Zero errors.

**Widths.** 1600, 1440, 968, 807, 600, 390 on 464 in both switch states:
no horizontal overflow at any step, the tab strip flush at 45.5
throughout, `scrollLeft` 0 throughout. At 390 the scope segments stretch
to 133.3 and 158.8, the read-out plate is 224 wide, the stars grow to 44
and the band still reports 1,190 nodes.

**Modes.** Base: `.refract-sr-blur` `blur(52px) saturate(1.18)` at opacity
0.55 over the veil. `prefers-reduced-transparency: reduce`: `filter: none`,
opacity 0.12, veil untouched. Lite: `.refract-sr-blur` `display: none` and
the band's floor leaning harder on the accent (0.16 against 0.10), so
nothing is left unpinned. `prefers-reduced-motion: reduce` takes the band
from 26 transitioning elements to 9, and the nine are Stash's, listed in
F10.

**Hover, with a real pointer through CDP.** Kin cell fill
`rgba(20,20,24,0.74)` to `rgba(24,22,28,0.86)`. The quietened rating
control opacity 0.4 to 1 on hover of `.refract-sr-quality`. Confirmed
against a no-hover run in the same batch, which reads the resting values.

**Sparse and empty entities.** A: 49 and 50 draw no plate, no mark layer
and no scope; 49 shows its Description row and 50 shows nothing between
the stars and the actions. B: studio 30, which has nothing at all, draws
a one-tile plate ("Part of"), keeps all six tabs with no counts, and
renders Stash's own empty list. With the switch off on B, studio 30 shows
the same six tabs, so the owned page matches the stock page on the
zero-count question rather than dropping destinations.

**Inventory.** Parent as "Part of" (756, and B's 30 and 47), aliases as
chips (505, and B's 1 and 47), o count as a tile (347 with 55, 1839 with
7), Stash IDs as endpoint pills, description as a full-width row (49, and
B's 47, subject to N7), tags through Stash's own `TagLink` (B's 47, first
time this has been rendered by any reviewer), the children as both a
ranked grid and the tab, favourite, organised and rating in the band, and
the three external-link dropdowns beside the name. The o-count tile
follows the scope. Custom fields could not be rendered: no studio on
either server has any.

**Coexistence.** With `refract.webglEntityGrids` and
`refract.webglSceneGrid` on beside the owned studio page, 464 at 1600
dark: band unaffected, scope control present and correct, 12 kin cells,
seven type pairs, the canvas grid replacing the DOM cards (493 nodes
against 1,190), zero errors.

**Voice.** No em dashes in the deployed `refract-studio.js` or
`refract-studio.css` (0 occurrences of each), no emoji, sentence case,
British English. "Auto tag", "Part of", "All 21 sites", "Show the top 12"
all read as plain nouns and verbs. The settings row's help text describes
what the switch does and no longer promises anything the build does not
deliver.

---

## 5. The open ledger

`docs/briefs/owned-pages/LEDGER.md`, rows that name or touch this surface.

| Row | Still true | Evidence |
|---|---|---|
| Zero-count destinations on an empty entity (T6) | **Not a studio-page problem** | B's studio 30, empty in every direction, keeps all six tabs with the switch on and with it off, which is what Stash's stock page does. The studio page can be struck from that row's scope; the row still stands for tag, performer and group. |
| Two tokens for the foundations (`--danger-tint`, an ink counterpart to `--scrim-rgb`) | **Yes, and the studio page adds two more literals** | `01_tokens.css` defines `--scrim-rgb` and no ink counterpart and no `--danger-tint`. `pages-studio/src/styles/cascade.css` writes `rgba(var(--danger-rgb), 0.14)` twice for the Delete recipe, so the row's count is higher than it says. |
| Retired `refract.pcHideRating` still read in `refract.js` | **Yes** | Three occurrences in the deployed `refract.js`, and the key is one of the 53 sitting on A's server. |
| Rig additions from the reviewers (PROBE_HOVER, PROBE_MEDIA, `Storage.prototype` seeding, the two-dev-plugin recipe) | **Yes** | `tools/measure/probe.js` still has neither `PROBE_HOVER` nor `PROBE_MEDIA`. I added both to my private copy again, which is the third lane to write the same twenty lines. |
| Group band tag chips take `04_filters`'s detail-pill treatment | **Yes, and the studio band is in the same position** | `04_filters.css:1225` excludes only `:not(.refract-tr *)`. Measured on B's studio 47: the band's tag chips are 26.6px tall on `rgba(255,255,255,0.08)` while the band's own alias chips are 24px on `rgba(255,255,255,0.05)`. Add the studio band to that row. |

Nothing else in the ledger names this surface. Two additions I would make
to it rather than to a fix list: **N3** (the wide scope unreachable on a
content-less network, identical with the switch off, so it is the theme's
and needs a ruling) and **N4** (the network grid restating the
subsidiaries tab, which is a composition decision rather than a defect).

---

## 6. What I could not exercise, and why

- **Custom fields.** No studio on either server has any, so
  `ExtensionSlot` and Stash's `CustomFields` inside the plate were never
  rendered. `extensionHasContent` was exercised only in its false branch,
  which is the branch F5 was about.
- **A favourited or rated studio.** None on A is favourited and one of
  2,401 is rated; the keybind writes are guarded, so the band was never
  seen in either state. `is-unrated` and `opacity: 0.4` were confirmed on
  the unrated path only.
- **Tags on the user's own library.** Zero of 2,401 studios carry tags.
  Everything in N6 is measured on the develop fixture.
- **Real touch input.** The 44px numbers are hit-test geometry taken with
  `elementsFromPoint`; no phone was used.
- **Save from the edit form.** Cancel was used on both doors, because
  Save writes and the guard would have made the result a lie about what
  Stash did.
- **A Stash with neither door.** `watchForNoDoor`'s warning path cannot be
  reached on either server here, since A has `StudioDetailsPanel` and B
  has both. The line it would print was read rather than measured.
- **The `--webkit-line-clamp` ellipsis as a signal.** N7 is measured as
  geometry and reachability. Whether the clamp's ellipsis reads as "there
  is more" to a person is a judgement I did not put in front of one.
