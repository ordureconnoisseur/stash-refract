# Owned studio page: review, round 4

Reviewer lane `review4-studio`. Nothing in the repo was changed but this
file; nothing was deployed; nothing was written to either database. The
write guard was on for every run on both servers and every mutation it
caught is listed below.

## Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998`, `StudioDetailsPanel` door |
| Stash B | the throwaway develop build at `http://localhost:9992`, no auth proxy, disposable database, `StudioPage` door |
| Build measured | `C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256 `ca92f4134aac`, `DEPLOYED_FROM.txt` ends `FULL TREE 5ce3b53 entity-pages (overseer, v1.25.0 candidate after fix round 3) 2026-09-07 06:42, parity 50/50`. Harness fingerprint `c594d0baaf09` on A, `2caa4ac1bd49` on B |
| Why the two fingerprints differ | line endings only. Every file in B's plugin copy is byte-identical to A's with `\r` stripped from both sides, checked over `refract.js` and all nineteen `css/*.css` |
| Tree parity | `refract.js`, `pages-studio/dist/refract-studio.js`, `pages-studio/dist/refract-studio.css`, `pages/dist/refract-pages.js`, `pages/dist/refract-pages.css`, `css/04_filters.css`, `css/08_misc_mid.css`, `css/10_pills_badges.css`, `css/14_light.css`, `css/18_entity_pages.css` all identical to the deployed copies with `\r` stripped. `entity-pages` has moved to `c41508d` since the deploy; the only change from `5ce3b53` is `docs/briefs/review3-scene/REVIEW.md`, so the deployed tree is still this branch's |
| Plugins present | no dev plugin of any lane is in `C:\Users\ethork\.stash\plugins\`. `advancedRating`, `Ascension`, `performerSource`, `refract-cards`, `stashScribe` and the rest of the user's set are |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9245, plus `tools/measure/entity/` (which `stamped.sh` reads `pre-light.js` from). `PROBE_LANE=review4-studio`. Nothing else was changed in either file |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`, one seed (`pre-ownStudioPage-on.js` or `-off.js`), then any extra |
| Two extras of my own | `pre-fullops.js`, which observes and records the WHOLE body of any `metadataAutoTag` / `studioUpdate` / `studioDestroy` request the guard then swallows (the shared guard truncates its log at 160 characters), and `pre-marker.js`, a stand-in third-party plugin described under N2. Neither writes anything |
| Accents | pinned per run the way `entity/pre-light.js` pins light mode: `refract.accent` forced through a `setItem` hook so the server pull cannot overwrite it, with the guard swallowing the write back. Purple, yellow, blue used |
| Studios on A | 464 Brazzers (21 children, 12 own), 458 TeamSkeet (73 children, 0 own), 505 Anal Vids, 49 Lez Poo, 50 SG-Video, 347 OnlyFans, 1839 lilijunex, 756 1By-Day, 4 Brazzers Exxtra |
| Studios on B | 1 Meridian Pictures, 23 Ferrule Group, 30 (empty in every direction), 46 SG-Reels, 47 One By Day (2 tags, 2 aliases, a long description) |

**Band boxes in this report are `.refract-sr-band`**, which is what rounds 2
and 3 quoted. `.refract-sr` is the wrapper 15px outside it on each side
(`padding: 0 15px`); a reading of `[12, 76.8, 1576, 418.4]` and one of
`[27, 76.8, 1546, 418.4]` are the same page.

**Neither server holds a preview key.** After every run,
`{ configuration { ui } }` on A holds 52 `refract.*` keys and not one is an
`own*Page`, a `webgl*` or a `studioPageDevMount`; `refract.accent` still
reads `purple` and `refract.lightMode` still reads `0`. On B the `refract`
object is absent entirely. The guard swallowed one `ConfigurePlugin` from
stash-tv per load on A, one `configureUISetting` per load on B, and exactly
the mutations the clicks and keys below asked for.

---

## 1. Verdict

All four of round 3's findings are closed on the deployed build, three of
them to the fix lane's own decimals and the fourth correctly filed as
Stash's rather than fixed, and the full click-through, both hand-back doors,
the resize sweep in both directions, the modes, the keyboard, determinism
and the leak test all read what the last two rounds read, with zero console
errors in every run on both servers. On that evidence the switch is safe to
ship as the default. What would embarrass the author first is the
confirmation dialog round 3 asked for: the owned page's Auto tag dialog puts
**Confirm** in the first tab stop where Stash's own puts **Cancel**, so on
the owned page Tab-then-Enter runs the irreversible library pass and on
Stash's page the same two keys dismiss it; second is that a hand-over still
destroys anything a plugin appended to the band and never gives it back, on
both doors, which is the open ledger row the performer page has already
been fixed for.

---

## 2. Re-verification of round 3

Round-3 review: `docs/briefs/review3-studio/REVIEW.md`. Fix lane:
`docs/briefs/studio-fixes-3/BUILD_LOG.md`. My own numbers, taken on the
deployed build with a real pointer and real keys.

| Round 3 | Status | What I measured |
|---|---|---|
| **R1** Auto tag fired an irreversible mutation with no confirmation | **Closed on both doors, byte-identical body** | A `/studios/464`, 1600x1000 dark, `PROBE_CLICKS`. The label and the accessible name are both `Auto tag…`, box `[100.2, 452.2, 81.4, 28]`. Click: `.modal-dialog` **1**, mutations on the wire **none** (swallowed 1, the stash-tv write only), three paragraphs reading "Auto tag content based on file paths." / "This will attempt to match your content against existing metadata." / "This process cannot be undone and may produce incorrect matches.". Cancel: modal 0, **zero mutations**. Confirm: modal 0, and the full recorded body is `{"operationName":"MetadataAutoTag","variables":{"input":{"studios":["464"]}},"query":"mutation MetadataAutoTag($input: AutoTagMetadataInput!) {\n  metadataAutoTag(input: $input)\n}"}`, character for character what the same page sends with the switch OFF through Stash's own dialog. B `/studios/47`, same three legs, same three paragraphs, and the same body against Stash's own for studio 47. Zero errors on all eight runs. See N1 for the one thing this fix did not carry across |
| **R2** the Auto tag label went white on a pale ground on hover, in light | **Closed, to the fix lane's decimals** | 464 at 1600 in light, real pointer on the button, rendered pixels, ground = the modal pixel of the button's own box inset 3px, ink = the computed colour composited over it. The hovered ink is now `rgba(0, 0, 0, 0.88)` (`--text`) in all three accents, not `rgb(255,255,255)`. purple ground `(231, 210, 250)` to **12.42**, yellow `(234, 220, 200)` to **12.86**, blue `(207, 221, 251)` to **12.65**. The three grounds are the review's three exactly and the three ratios are the fix lane's three exactly. Edit and Delete are untouched and clear the floor at rest in the same run (10.19 and 7.76 on their own grounds) |
| **R3** both text disclosures lost contrast on hover in light | **Closed, on both controls, both modes** | Real pointer, rendered pixels, ground = modal pixel of the control's own box inset 2px. `.refract-sr-kin-more` on 464 at 1600: light **11.36 at rest, 10.12 on hover**; dark **7.45 / 6.70**. `.refract-sr-more` on B 47 at 600: light **11.36 / 10.12**; dark **7.40 / 6.64**. Every one of those six is the fix lane's number to the hundredth. Both boxes are identical hovered and not (`[1500.9, 294.2, 53.6, 16.8]` and `[45.5, 420.5, 26.7, 16.2]`), so the spread shadow moved nothing. The glaze does not stack: 2px outside the left edge reads `(246,238,252)` in light against `(246,238,252)` inside the box, and `(30,20,40)` against `(30,20,40)` in dark |
| **R4** three controls in the tab order have no accessible name | **Still true, correctly filed** | Chrome's accessibility tree over CDP on 464 at 1600, `.refract-sr button, .refract-sr a`: 29 nodes, of which the link, Twitter and Instagram dropdown toggles announce as `button` with an empty name and the five rating stars announce as `0`. The band names its own: "Add to favourites", "Mark as organised", "All 21 sites", "stashdb.org" with the UUID as its description, "Edit", "Auto tag…", "Delete", and every network cell by studio and count. The row is in the ledger's inherited-from-Stash section and belongs there |

**Tally: three of three fixes closed, plus the one ledger filing, all four
verified.** Nothing in the three fixes regressed anything I could find; the
regression sweep is in section 5. Two new findings (N1, N3) sit beside R1
and the hidden-header question rather than contradicting them.

---

## 3. Rounds 1 and 2, spot-checked

Re-run by those rounds' own steps and numbers.

| Earlier | Status | What I measured |
|---|---|---|
| **F1 / N-door** one door per Stash | **Still closed** | A logs `owns /studios/464` and `mounted through StudioDetailsPanel, because StudioPage is not a patch point on this Stash`; B logs `mounted through StudioPage` and has zero `.refract-sr-host`. One band on each |
| **F2 / N3** scope control on a content-less network | **Still closed** | A 458: scope 1, tabs `['Subsidiary Studios73']`, band `[27, 76.8, 1546, 298.5]`, round 3's number. B 23: scope 1, band `[27, 76.8, 1546, 326.1]`. A 756 and every sparse studio: scope 0 |
| **F3** kin cells and Part of are in-router | **Still closed** | A marker written before the click survives it. clicking a kin cell goes from `/studios/464/scenes` to `/studios/4/scenes`, `history.length` 3 to 4, band title "Brazzers Exxtra Part of Br…", kin 0. `history.back()` returns to 464 with 12 kin cells and 1190 nodes, `history.forward()` returns to 4. Zero errors |
| **F4** tab strip alignment | **Still closed at every width and through every resize** | First visible tab x = **45.5** against an action-row x of 45.5 at 1600, 1440, 968, 807, 600 and 390, in both modes, and after 1600 to 390, after 390 to 1600, and after 1600 to 390 to 1600 |
| **F5 / N4** no hairline plate, no restated grid | **Still closed** | Sparse band boxes: A 49 `[.., 184]`, A 50 `[.., 137.4]`, A 347 `[.., 199.6]`, A 1839 `[.., 283.7]`, B 30 `[.., 199.6]`, B 46 `[.., 137.4]`, all with kin 0 and scope 0. `/studios/464/childstudios` has `.refract-sr-kin-cell` 0 |
| **F6** light plus yellow tab label | **Still closed** | Covered by R2's yellow run: the light yellow band reads its action row at 12.86 and the disclosures at 10.12 |
| **F7** the 44px floor | **Still closed** | The description disclosure's hit area walks out to **44 by 44** at both 600 and 390 on B 47, and the elements just past all four edges are the paragraph, a tile label, the band and the details row, none of them a control |
| **F9** collapse chevron dropped | **Still closed by ruling**, with a correction to how it was described | Round 3 wrote "with it on the header is not rendered". On door A the header IS rendered, at `display: none`, with 14 buttons and links inside it. See N3 |
| **F10** four minors | **All four unchanged** | Scope segments 154/154 at 1600 and **133.3 / 158.8** at 390; "Stash IDs" still plural over one pill; nine elements still transition under `prefers-reduced-motion: reduce` against 26 without it |
| **N2** seven size and weight pairs | **Still closed** | Every visible text leaf in `.refract-sr` on 464 at 1600: **7** pairs, 28/600, 17.5/600, 12.88/400, 12.25/600, 12.25/400, 11.2/500, 10.08/600 |
| **N6** two chip recipes | **Still closed** | B 47 dark: alias and tag chips agree on height 24, fill `rgba(255,255,255,0.05)`, padding `0px 10px`, radius 9999px, border 1px `rgba(255,255,255,0.12)`, 11.2/500, margin 0. `line-height` is still 16.8 against 11.2, which the fix log flagged itself and which does not move the ink |
| **N7** the description clamp | **Still closed** | B 47: at 1600 and 807 no control is drawn; at 600 clamp 4, scroll 168 / client 84, More opens to 168 with `aria-expanded` true and the label "Less", closes back to 84; at 390 clamp 4, 294 / 84, opens to **294** and takes the band 517 to **727** and back. No horizontal overflow at any step |
| **N8** edit returned differently through the two doors | **Still closed for the band; NOT closed for anything a plugin put on it** | A 464: band 1, host 1, 1190 nodes; after Edit, band 0, host 0, Stash's header `block`, 318 nodes, 19 inputs; after Cancel, band 1, host 1, 12 kin cells, scope 1, owned true, 1190 nodes, and still there 3s later. B 47: 527 nodes, then 221 in edit, then 526 back, band present, owned true. Both doors hand back cleanly. What does not come back is N2 below |

---

## 4. New findings, ranked by how often a user would hit them

### N1. The Auto tag confirmation's first tab stop is Confirm, where Stash's is Cancel

**Steps.** `/studios/464`, owned page on, 1600x1000, dark. Click **Auto
tag…**, then press Tab, then Enter. Then the same page with
`refract.ownStudioPage = "0"`, through Stash's own **Auto tag…**.

**What happened.** Real pointer, real keys, the guard on.

| after opening the dialog | owned page | switch off (Stash's own) |
|---|---|---|
| dialog component | `AlertModal` | Stash's `ModalComponent` |
| footer order | `Confirm` (danger), `Cancel` (secondary) | `Cancel` (primary), `Confirm` (danger) |
| focus on open | the modal `div`, `tabindex="-1"`, in both | same |
| after one Tab | **`BUTTON.btn btn-danger "Confirm"`** | `BUTTON.ml-2 btn btn-primary "Cancel"` |
| after Tab then Enter | modal 0 and **`MetadataAutoTag {"input":{"studios":["464"]}}` on the wire** | modal 0, **zero mutations**, focus back on the Auto tag button |
| after Tab, Tab, Enter | modal 0, zero mutations, focus back on the Auto tag button | (not measured) |
| Escape | does not close it | does not close it either, so that half is Stash's |

**What should happen.** The dialog exists to interpose a deliberate step in
front of an operation that cannot be undone. A keyboard user's first
movement into it should not land on the irreversible half, and on Stash's
own page it does not. Either give Cancel the initial focus, or order the
footer the way Stash's own dialog orders it.

**Not the Delete dialog.** I checked, because the same `AlertModal` draws
it: the owned Delete dialog's first tab stop is `Delete` (danger), and
**Stash's own Delete dialog behaves identically**, because Stash also uses
`AlertModal` there. Delete is at parity and is not part of this finding.
Auto tag is the one place where Stash chose a Cancel-first dialog and the
owned page substituted a Confirm-first one.

**Rule.** P4, "Restyle, never reimplement ... Stash owns behaviour": the
shape of the safeguard is part of the safeguard. 6.14 on dialogs, and
10.3's focus line, which says to count the controls and count what focus
does on them rather than assume. The `studio-fixes-3` build log names the
button order as "one deliberate difference from Stash's own dialog" and
gives the reason (one dialog across three owned pages rather than three);
what it does not do is say what the difference costs, and the cost is that
the two keys everyone uses to dismiss a dialog now run the job.

**Frequency.** Every keyboard user who opens the confirmation, on every
studio page, both doors, both modes. Lower than a pointer path, higher than
zero, and the cost of one wrong press is a metadata pass across the library
that cannot be undone.

**Fix.** Build, and small: `AlertModal`'s props already carry
`confirmButtonText` and `confirmVariant`, so if it has no focus or ordering
prop the answer is an `autoFocus` on Cancel or a `useEffect` that focuses it
when `show` turns true. It reaches `pages-tag/src/tag/ActionBar.tsx` and
`pages/src/performer/ActionBar.tsx` in the same shape, so it wants to be one
change in whatever module ends up holding this dialog.

---

### N2. A hand-over destroys anything a plugin appended to the band, and the hand-back does not give it back

**Steps.** `/studios/464` (door A) and `/studios/47` (door B), owned page on,
1600x1000, dark. Load, click **Edit**, scroll to the edit form's **Cancel**,
click it, wait three seconds.

**What happened.** Measured with `pre-marker.js`, a stand-in third-party
plugin that copies the two behaviours the ledger names for Advanced Rating:
it injects only when `window.location.pathname` CHANGES against its own
`lastPath`, and it dedupes on whether its node exists anywhere in the
document. It appends one `<span id="rv4-marker">` to `.refract-sr-band`.

| leg | door A | door B |
|---|---|---|
| loaded | marker present, injections 1, band 1, host 1, `#studio-page` nodes **1191** | marker present, injections 1, band 1, nodes **527** |
| in edit | **marker gone**, band 0, host 0, nodes 318 | **marker gone**, band 0, nodes 221 |
| after Cancel | **marker still gone**, injections still 1, band 1, host 1, 12 kin cells, scope 1, nodes **1190** | **marker still gone**, injections still 1, band 1, nodes **526** |
| 3s later | unchanged | unchanged |

The one-node difference between 1191 and 1190, and between 527 and 526, is
the plugin's node, and it is the whole finding: the band comes back
perfectly and the plugin's contribution to it does not, because the page
never navigated and so nothing the plugin listens for ever fired.

**Advanced Rating specifically is not affected, and I checked rather than
assumed.** `advanced-rating-ui.js` declares exactly two domains, `scene` and
`performer` (`const pollTimers = { scene: null, performer: null }`,
`lastPaths = { scene: null, performer: null }`), so it injects nothing on a
studio page. Nor does anything else on this Stash: sweeping every element
under `#studio-page` for a class the theme and Stash do not mint returns
only refract's own `stash-*` injections. So today this is **latent on the
studio page**: real mechanism, no live victim. The preamble asked for the
answer either way, and the answer is that the port is still wanted and the
button in question is not one this page draws.

**What should happen.** What `pages/src/performer/PerformerRoute.tsx` now
does: the band stays MOUNTED for the length of the hand-over and leaves the
DOCUMENT through a portal whose container the route lifts out, so React's
tree and every injected node survive while nothing of ours answers a
`document` query.

**Rule.** The open ledger row "A hand-back has to give a plugin its nodes
back, and four pages have not been taught how", which names the scene,
studio, tag and group pages explicitly. 6.20 rule 1, "theme their surfaces
with our tokens; never change their behaviour", and P4.

**Frequency.** Every Edit on every studio page, on both doors, for any user
running a plugin that anchors on this band. Zero users today on this Stash.

**Fix.** Build, and the ledger already says it should be a shared module
rather than a fifth per-lane patch. Note for whoever writes it: the file it
would sit beside, `useHandBack.ts`, is now at **five** verbatim copies
(`pages/src/`, `pages-group/src/group/`, `pages-scene/src/scene/`,
`pages-studio/src/studio/`, `pages-tag/src/tag/`), not the four the ledger
row was written at.

---

### N3. Door A leaves Stash's own studio header in the document, hidden, and its `.details-edit` comes first

**Steps.** `/studios/464`, owned page on, 1600x1000. Count
`.details-edit`, `button[class*="star-fill"]` and the buttons under
`#studio-page .detail-header`. Then the same on B 47.

**What happened.**

| | door A, switch on | door B, switch on | door A, switch off |
|---|---|---|---|
| `#studio-page .detail-header` | present, `display: none`, **14** buttons and links | absent | present, `display: block`, 40 |
| `.details-edit` in the document | **2**, and the FIRST in document order is the invisible one | 1 | 1 |
| rating star buttons | **10** (five in the band, five in the hidden header) | 5 | 5 |
| duplicate element ids | none | none | none |

Nothing is announced twice and nothing is focusable twice, because
`display: none` removes the subtree from both the accessibility tree and the
tab order: the focus walk over the band finds 29 stops and the visible
focusable count under `#studio-page` is 132 with the switch on against 133
with it off. So this is not an accessibility defect. It is the standing-state
twin of N2: the ledger row says in as many words that "Ascension and
performerSource both dedupe on whether their own node exists anywhere in the
document, and performerSource takes the first `.details-edit` it finds", and
on door A the first `.details-edit` is one no user can see, on every studio
page, permanently rather than for the length of a hand-over.

This is the price of an otherwise correct decision, and the build log states
the decision: Stash's panel has to stay mounted because the Edit button
reaches Stash's own toggle through it, and CLAUDE.md's own rule is to leave
the native node in place and CSS-hide it. So the finding is not "unmount
it"; it is that the page has the hidden-copy problem the performer lane
identified, in its resting state, and the answer the performer lane found
(out of the document through a portal, not `display: none`) is the one that
would close it here too.

**Rule.** The same ledger row as N2. 6.20 rule 2, "their DOM is weather".

**Frequency.** Every studio page on door A, which is every released Stash,
for any user running a plugin that anchors on `.detail-header` or
`.details-edit`. Zero users today, for the reason in N2.

**Fix.** Build, and the same module as N2 rather than a second mechanism.

---

### N4. The action row's three labels and the delete question are hardcoded English

**Steps.** Read `pages-studio/src/studio/ActionBar.tsx` against
`ui/v2.5/src/components/Shared/DetailsEditNavbar.tsx` in
`Projects\stash-fork`, then compare the rendered dialogs.

**What happened.** The lane went to real trouble to localise the Auto tag
warning: `AUTO_TAG_MESSAGE_IDS` carries
`config.tasks.auto_tag_based_on_filenames`,
`config.tasks.auto_tag_confirm` and `config.tasks.auto_tag_warning` through
Stash's own `FormattedMessage`, with an English fallback for a Stash that
does not publish react-intl. The three button labels beside it, and the
delete question, did not get the same treatment:

| | owned page | Stash's own |
|---|---|---|
| Edit | literal `Edit` | `intl.formatMessage({ id: "actions.edit" })` |
| Auto tag | literal `Auto tag&#8230;` | `<FormattedMessage id="actions.auto_tag" />…` |
| Delete | literal `Delete` | `actions.delete` |
| delete dialog | literal `"Delete " + studio.name + "?"` | `dialogs.delete_confirm`, `"Are you sure you want to delete {entityName}?"` |

Measured on the rendered pages: the owned dialog reads "Delete Brazzers?"
and Stash's reads "Are you sure you want to delete Brazzers?". On an
English Stash the difference is a matter of taste and the owned wording is
the better one by 6.21. On any other locale, a band that translated its
warning paragraph sits above three buttons that did not.

**What should happen.** The same helper the warning already uses.
`plugin-api.ts` gained `formattedMessage()` in round 3 precisely for this,
so the labels are three call sites away from correct and the dialog is one
more with an `entityName` value.

**Rule.** P6, "nothing Stash could do before a redesign may become
impossible after it", read at the level it is meant: a translated label is
something Stash did. 6.21, since the voice rules govern words the theme
owns and these are words Stash owns.

**Frequency.** Every studio page for every user not running Stash in
English. Invisible to everyone else.

**Fix.** Build, but **not this lane's alone**: all four owned pages do the
same thing. `pages-tag`, `pages-group` and `pages/src/performer` each write
`"Delete " + entity.name + "?"` and `confirmButtonText="Delete"` in their
own `ActionBar.tsx`. This is a ledger row and one shared pass, in the same
place as N1's dialog, rather than four copies of a fix.

---

## 5. What passed, so the fix lane does not re-verify it

**Determinism.** Five cold loads of `/studios/464` at 1600 dark returned
identical numbers every time: one `.refract-sr`, one host, band
`[27, 76.8, 1546, 418.4]`, 12 kin cells, scope 1, 1,190 nodes under
`#studio-page`, zero errors, one swallowed write.

**No leaks over five round trips.** Kin cell to `/studios/4` and
`history.back()` five times: exactly one `.refract-sr`, one host and one
`.refract-sr-band` at every one of the eleven snapshots, node counts 1,190
and 5,120 alternating with no drift, zero errors, and one band and one host
in the document at the end.

**The resize sweep, both directions, and the round trip.** 1600 to 390,
390 to 1600 and 1600 to 390 to 1600 with a 1500ms settle after each, on A 464. At the
settling width the band box, the tab strip (45.5 against a content edge at
45.5), the kin count, the scope control and the node count all read what a
cold load at that width reads, and `scrollWidth` equals `clientWidth` at
every step. Nothing froze across the breakpoint in either direction.

**Widths, both modes.** 1600, 1440, 968, 807, 600, 390 in dark and light,
twelve runs: band `[27, 76.8, 1546, 418.4]`, `[27, 76.8, 1386, 418.4]`,
`[27, 111.8, 914, 472.6]`, `[27, 53.8, 753, 509.1]`, `[27, 53.8, 546, 553.6]`,
`[27, 12, 336, 610]`, identical in both modes and identical to
`studio-fixes-3`'s own table. 1,190 nodes and no horizontal overflow at
every one.

**Modes.** Base `.refract-sr-blur` `blur(52px) saturate(1.18)` at opacity
0.55. `prefers-reduced-transparency: reduce`: `filter: none`, opacity
**0.12** (still the open ledger row). Lite: `display: none`.
`prefers-reduced-motion: reduce`: 26 transitioning elements to 9. **Zero
elements with a `backdrop-filter` anywhere in the band** in all five
conditions, and the action row keeps its composite ground in every one.

**Focus and tab order.** 29 focusable controls in the band, focus emulation
on and a real Tab pressed first. All 29 change on focus, all 29 match
`:focus-visible`, and all 29 take the house ring `outline: rgb(192,132,252)
solid 2px`; the favourite, organised, scope, disclosure and kin controls add
a shadow as well. **Zero controls without a ring.** DOM order is favourite,
organised, three link dropdowns, five stars, two scope segments, the Stash
ID pill, the network disclosure, twelve kin cells, Edit, Auto tag, Delete:
round 3's order exactly, so the three fixes moved no tab stop. Stash's
zero-count tabs are `display: none` and correctly out of the tab order.

**Keyboard, with real key presses.** `f` fires exactly one `StudioUpdate
{id: "464", favorite: true}`. `r` then `3` fires exactly one `StudioUpdate
{id: "464", rating100: 60}`. `3` alone fires nothing. `e` opens Stash's edit
form, the band goes and Stash's header returns to `block` with 19 inputs.
Every write was swallowed. Pressing `f` while the Auto tag dialog is open
fires nothing, which is the accepted divergence already in the ledger.

**The full click-through.** Scope narrow to wide to narrow on 464: `data-scope`
`own`/`all`/`own`, `#showSubContent` unchecked/checked/unchecked, tab counts
`Scenes12 Performers6 Subsidiary Studios21` to `Scenes980 Performers214
Subsidiary Studios21` and back, cards 12 to 40 and back, a `window` marker written before the
first click alive at the end. Tabs: Scenes to Performers to Subsidiary
Studios: `/studios/464/scenes`, then `/performers`, then `/childstudios`;
cards 12, 6, 21; kin cells 12, 12, 0 (N4's guard); scope 1, 1, 0 (F2); the
active tab label following each time. Stash's tabs REPLACE history rather
than push it (`history.length` stays 3 across both clicks) and they do the
same with the switch off, so that is Stash's and not the page's.

**Delete.** Opens `Delete Brazzers?` with Delete and Cancel; Cancel closes
it with zero mutations and the band intact. I did not press Confirm.

**Sparse and empty.** A 49, 50, 347, 1839, 505, 458, 756 and B 30, 46, 1, 23
all match the fix lane's table, and B 30, empty in every direction, keeps
all six tabs with the switch on.

**Switch off.** A 464: owned false, zero `.refract-sr`, zero hosts, Stash's
header `block`, two `.detail-item`, 1,144 nodes, first tab at 45.5. B 47:
owned false, three detail items, 531 nodes. Both are round 3's numbers, and
neither logs a `[refract-studio]` line or an error.

**Coexistence.** With `refract.webglEntityGrids` and `refract.webglSceneGrid`
on beside the owned studio page, 464 at 1600 dark: band `[27, 76.8, 1546,
418.4]` unchanged, scope 1, 12 kin cells, tab strip flush, 493 nodes against
1,190, zero errors.

**Hover, with a real pointer.** Kin cell fill `rgba(20,20,24,0.74)` at rest
to `rgba(24,22,28,0.86)` under the pointer. The quietened rating control
opacity 0.4 to 1 on hover of `.refract-sr-quality`. Both confirmed against a
no-hover run in the same batch.

**The band's micro-type clears its floors in both modes**, measured from
rendered pixels rather than from the tokens: the network cell's studio name
6.15 dark and 6.82 light, its count 15.56 and 15.99, the network eyebrow
6.28 and 6.90, the tile label 6.15 and 6.82.

**The quietened unrated rating control is the theme's treatment, not this
page's.** Its five stars read **1.45:1** dark and **1.21:1** light against
the band, which is far under any floor, but with the switch OFF Stash's own
header on the same studio reads **1.58** and **1.17**, because
`.rating-stars` is at opacity 0.4 there too. The owned page reproduces what
the theme already does rather than introducing it, and it restores full
strength on `:hover` and on `:focus-within`, so a keyboard user reaches it.

**Voice.** Sentence case, British English, plain nouns and verbs, no em
dashes and no emoji in the deployed `refract-studio.js` or
`refract-studio.css`. "Auto tagging is switched off for this studio" as the
title on a disabled Auto tag is the right sentence in the right place. The
one voice finding is N4, and it is about words Stash owns rather than words
the theme wrote.

---

## 6. The open ledger

`docs/briefs/owned-pages/LEDGER.md`, rows that name or touch this surface.

| Row | Still true | Evidence |
|---|---|---|
| The studio page's scope control wants the tag page's `data-refract-other-scope` marker | **Yes** | `pages-studio/dist/refract-studio.js` contains no `other-scope` marker; `pages-tag/dist/refract-tag.js` has one; the CSS exception at `18_entity_pages.css:129` is still keyed on `.tag-tabs`. Unchanged since round 3 |
| The reveal control's hover is a no-op in `pages/` and `pages-studio/` | **CLOSED, and I read the same numbers** | R3 above. 11.36 to 10.12 in light and 7.45 to 6.70 in dark on the network disclosure, 11.36 to 10.12 and 7.40 to 6.64 on the description disclosure. The row is already marked closed and the closure holds |
| One veil token for the four bands | **Yes** | `--refract-sr-veil-rgb`, `--refract-tr-veil-rgb`, `--refract-gr-veil-rgb` and `--refract-eh-veil` are still four declarations in four files |
| The owned studio band answers reduced transparency at 0.12 | **Yes** | `prefers-reduced-transparency: reduce` on 464 at 1600: `.refract-sr-blur` `filter: none`, `opacity: 0.12`. The tag and group bands and the theme's performer band are at 0.35 |
| The owned pages disagree about how a hand-over ends | **Yes, and the count has moved** | `useHandBack.ts` is now **five** verbatim copies, not four: `pages/src/`, `pages-group/src/group/`, `pages-scene/src/scene/`, `pages-studio/src/studio/`, `pages-tag/src/tag/`. The row's own words, "the fourth copy is the moment to write it", are a copy overdue |
| A hand-back has to give a plugin its nodes back, and four pages have not been taught how | **Yes, now measured on this surface** | N2 and N3. The studio page is one of the four and both its doors lose an anchored node on Edit and never restore it |
| Two tokens for the foundations (`--danger-tint`, an ink counterpart to `--scrim-rgb`) | **Yes, at the count the row carries** | `rgba(var(--danger-rgb), ...)` appears 5 times in `pages-studio/src/styles/cascade.css`, 4 in `pages-tag`'s and 4 in `pages-group`'s: thirteen |
| The owned pages disagree on the weight of a text disclosure | **Yes, and it is down to the two answers the row predicted** | `.refract-sr-more` and `.refract-sr-kin-more` measure 11.2 / 500 on the live page; `.refract-gr-more` and `.refract-tr-reveal` are `--fs-sm` at 500 in source; `pages/`'s `.refract-pr-more` is `--fs-base` at 600. Three against one, and the one is another lane's |
| Rig additions from the reviewers, with `PROBE_CLICKS` outstanding | **CLOSED** | The shared `tools/measure/probe.js` now carries `PROBE_CLICKS="x,y;x2,y2"` at line 352, a real press and release at each point 900ms apart. This round proved R1's three legs with it and changed nothing but the port. Every other addition the row listed is already in |
| Six lanes' dev plugins are live on this Stash | **Still closed** | None of the six is in `C:\Users\ethork\.stash\plugins\`, and no `dev-seed.js` is setting `refract.ownStudioPage` in a real browser |
| Three controls in the studio band's tab order have no accessible name | **Yes** | R4 above, re-read from Chrome's tree |
| Zero-count destinations on an empty entity (T6), struck for the studio page | **Still struck** | B 30, empty in every direction, keeps all six tabs with the switch on and off |

Three things I would add to the ledger rather than to a fix list.

- **`08_misc_mid.css`'s `.details-edit .btn.btn-secondary:hover` ink is
  white-on-white in light, and the number is 1.00:1.** The row already
  exists; round 3 declined to quote a ratio and `studio-fixes-3` scoped its
  fix to the owned action row and left the theme's rule. Measured now, one
  Edit click from this surface: the edit form's "Set image…" hovers to
  `color: rgb(255,255,255)` on `rgba(255,255,255,0.7)` over a white page,
  and the rendered ground inside its own box is `rgb(255, 255, 255)`, so
  the ratio is exactly **1.00**. Identical with the switch OFF, so it is
  the theme's and it reaches every entity page's edit form.
- **The Save button on the same form reads 1.29:1 in light.** Round 3's
  second note, now with the number: `color: rgba(74, 222, 128, 0.45)` over
  `background-color: rgba(34, 197, 94, 0.06)` composites to
  `rgb(169, 239, 194)` on a rendered ground of `rgb(247, 253, 248)`. Same
  block, same window, present with the switch off.
- **N4**, the hardcoded English labels, which is all four owned pages and
  wants one pass rather than four.

---

## 7. What I could not exercise, and why

- **A real third-party plugin anchored on a studio header.** None exists on
  this Stash: Advanced Rating declares `scene` and `performer` only, and
  nothing else injects into `#studio-page`. N2 is measured with a stand-in
  that copies Advanced Rating's two documented behaviours, which is evidence
  about the mechanism and not about a victim.
- **Custom fields.** No studio on either server has any, so `ExtensionSlot`
  and Stash's `CustomFields` inside the plate were never rendered.
- **A favourited or rated studio.** None on A is favourited or rated; the
  keybind writes are guarded, so the band was never seen in either state,
  and `is-unrated` was confirmed on the unrated path only.
- **A studio with `ignore_auto_tag` set**, which is the disabled state of the
  Auto tag button and its title "Auto tagging is switched off for this
  studio". None on either server carries the flag.
- **Tags on the user's own library.** No studio on A carries tags; N6's
  chip re-verification is measured on B 47.
- **Save from the edit form.** Cancel was used on both doors; Save writes,
  and the guard would have made the result a lie about what Stash did.
- **Auto tag and Delete actually running.** R1 and N1 are measured as "the
  mutation went on the wire", read out of the guard's swallow log and my
  own full-body recorder. Nothing reached either server, which is the point
  of the guard. I never pressed Confirm on a Delete dialog.
- **Real touch input.** The 44px numbers are hit-test geometry taken with
  `elementFromPoint`; no phone was used.
- **A Stash with neither door.** `watchForNoDoor`'s warning path cannot be
  reached on either server here.
- **The eight-accent light table in full.** R2 was re-measured on the three
  accents the review and the fix lane both used (purple, yellow, blue);
  matching all three to the hundredth is good evidence the other five did
  not move.
