# What Refract hides that Stash shows

Swept 2026-09-06 for the regressions lane, after forum report 206 found
four things Stash draws by default that had stopped appearing without
anyone deciding they should.

**Scope.** Every rule in `css/*.css` and every line in `refract.js` that
sets `display: none`, `visibility: hidden`, removes a node or skips
rendering, where the target is a **Stash-owned** element on the scene
page, the performer page, the studio page, the tag page, the group page
or a list toolbar. Refract's own injected nodes (`refract-`, `st-`,
`stash-perf-`, `stash-cat-`), third-party plugin nodes (Ascension
`hon-`, Advanced Rating `adv-`, multiview `mv-`), video.js internals
(`vjs-`), the navbar, settings pages, modals and the lightbox are out of
scope.

The extraction found 285 hide declarations across the stylesheets, 199
of which name a Stash-owned hook. After scoping, 62 rows are in scope
and are listed below.

**Verdicts.**

| | meaning |
|---|---|
| **REPLACED** | Refract draws an equivalent carrying the same capability. |
| **SETTING** | the user can switch it back on; the setting is named. |
| **MODE** | hidden only in a mode where the surface genuinely differs, and present in the default. |
| **DEDUPE** | the same fact is shown elsewhere on the same surface. |
| **COSMETIC** | carries no information or capability. |
| **GAP** | no equivalent and no switch. The category this sweep exists to find. |
| **DEAD** | the selector matches nothing in this Stash; hides nothing. |

A replacement has to carry the **capability**, not merely the number.
Moving a one-click control to another tab is not a replacement: that
exact reasoning is what removed the O counter, which is regression 1.

---

## GAP: fixed by this lane

Every row here is fixed. Hashes are on `regressions-1.24`.

| # | where | what Stash shows | what was lost | fix |
|---|---|---|---|---|
| G1 | `css/07_scene_details.css:2820` | the play and O count buttons in the scene toolbar | a one-click O counter, on the surface you are looking at | hide removed, `899652e` |
| G2 | `refract.js` `stTagRowBudget` | the scene's tag list | an unmeasurable pane showed all 138 tags and took the performer row's anchor with it | fallback and settle, `6d3b135` |
| G3 | `refract.js` `wrapSceneTagList` | the scene's tag chips | clones inherited an inline `display: none` across a navigation: 15 of 24 chips in the DOM and invisible | `f2397e0` |
| G4 | `css/08_misc_mid.css:8266` | the performer's Details (biography) and the studio and tag pages' Description | the field entirely; nothing else on the page carries it | full-width row, `7f0f13c` |
| G5 | `css/08_misc_mid.css:8271` | the performer's Career length | the field, on any performer whose career has no four-digit year to build the standing row's Active cell from | gate on `refract-ph-has-active`, `7f0f13c` |
| G6 | `refract.js` `refractPhBuildCard` | (the card customiser's own contract) | the performer page's card ignored the front-pill slot list entirely | `65679bc` |
| G7 | `css/07_scene_details.css:1020` | Created at, Updated at, Production date, Scene code, Director | Created at and Updated at appear nowhere else in the application; Director is a link. The comment said "hidden per user preference" and no preference existed | switch, default on, `359864b` |
| G8 | `css/07_scene_details.css:1052` | the last row of that same strip | `.col-12 > h6:last-child` matched the metadata strip too, eating Updated at or Director depending on the scene | `f49bc21` |
| G9 | `css/04_filters.css:776` | the filter sidebar and its toggle button | a standing panel of one-click filters over ten fields, and any way to open it. The toolbar's Filter button is a modal, not a toggle | hide removed, margin reset scoped, `b64ac8a` + `5263bde` |
| G10 | `css/12_mobile.css:1121` | the display-mode buttons (Grid, List, Wall, Tagger) | on a phone, both Stash's group and Refract's mirror were hidden and the sheet never carried it: a phone could not leave Grid | sheet row, `84ed733` + `1b55103` |
| G11 | `css/12_mobile.css:1058` | the random-sort reshuffle button | re-rolling a random order on a phone | sheet row, `84ed733` |
| G12 | `css/12_mobile.css:1044` | the list Play button | playing through a list on a phone | sheet row, `84ed733` |
| G13 | `refract.js` `initPerformerCards` | the performer card's popover row: Groups, Images, Galleries and the tag count, each a link or a hover list | four click-throughs, on most cards: 817 of 1,262 performers here carry tags, 126 images, 104 galleries | four new front-strip slots, `d623cb1` |
| G14 | `css/16_playing_card.css:322` | the country flag on a performer card, which is a link to everyone else from that country | browsing by country from the grid | the caption takes the href, `b9af82d` |
| G15 | `css/16_playing_card.css:314` | the performer's disambiguation | two performers with the same name were the same card | redrawn in the name banner, `b9af82d` |
| G16 | `refract.js` `stClampDescription` | (Refract's own leak) | one stray Read more button per navigation, each pushing the tag list 41px down and changing where it folded | orphan sweep, `b6925f6` |

G16 is Refract's node rather than Stash's, so it is not strictly a
hidden-Stash row; it is here because it was the direct cause of the
non-determinism in G2 and belongs with it.

---

## REPLACED

Refract draws an equivalent that carries the capability.

| where | Stash's element | Refract's equivalent |
|---|---|---|
| `css/07_scene_details.css:2704` | the scene toolbar's five stars | the tier chip is a disclosure: clicking it opens Stash's own star row in place, measured at 356 x 31 with five live buttons. 6.6 permits exactly this |
| `css/07_scene_details.css:584` | the scene and gallery studio logo image | the injected `.st-studio-name` text label; which of the two shows is the "Studio banner" setting |
| `css/07_scene_details.css:1054` | the redundant "Performer" heading | the performer carousel's own header, over Stash's real cards |
| `css/07_scene_details.css:2461` | FontAwesome glyphs inside the counter, organised and kebab controls | a matching `::before` mask icon per control, one family at one weight (6.12); the control is untouched |
| `css/04_filters.css:1334` | the `.scenes-stats` text | `.refract-stats-overlay`, the same count, duration and size on one line |
| `css/08_misc_mid.css:2579` | the page-count dropdown chevron | the kept "page X of Y" button opens the same popover with the same number field |
| `css/12_mobile.css:1038` | the zoom slider on a phone | "Cards per row" in the mobile sheet; coarser, same job |
| `css/18_entity_pages.css:61` | the studio, tag and group URL list | the `.name-icons` external-links dropdown, built from the same `urls` array |
| `css/18_entity_pages.css:315` | the "include sub-studio content" switch | `.refract-scope`, which forwards its click to that same input, and only replaces it once the proxy is live |
| `css/03_cards.css:486` | the nested scene-card rating banner | Refract's own direct-child banner, same value, both non-interactive |
| `css/16_playing_card.css:302` | the performer card's rating banner | the Rating stat pill, parsed from that banner before it is hidden |
| `css/16_playing_card.css:308` | the performer card's title | `.refract-pc-name-banner`, reading the same name |
| `css/16_playing_card.css:166` | the favourite heart, at opacity 0 | still clickable and revealed on hover; the heart-particle layer is the state indicator |
| `css/16_playing_card.css:1984` | the performer page's photo (`visibility: hidden`) | the flip stage over the same box, forwarding clicks to the real image's lightbox button |
| `css/08_misc_mid.css:7693` | the performer's comma-run of aliases | alias chips with a show-all disclosure, from the same text |
| `css/08_misc_mid.css:8266` | the performer's tag row in the read-out grid | the real `.tag-item` links, cloned with their hrefs, behind a count toggle |

16 rows.

---

## SETTING

Named, user-reachable, in Settings > Interface > Refract.

| where | setting | key or class |
|---|---|---|
| `css/09_buttons.css:230,281` | "Active-filter chips" | `refract.showFilterTags` |
| `css/07_scene_details.css:639` | "Studio banner" (the other face of the logo rule above) | `refract-studio-banner` |
| `css/07_scene_details.css:1020` | "Scene metadata" (added by this lane, default on) | `refract.hideSceneMeta` |
| `css/03_cards.css:2184` | Scene card > "Rating banner" | `refract-sc-hide-rating` |
| `css/03_cards.css:2195` | Scene card > "Studio logo" | `refract-sc-hide-studio` |
| `css/03_cards.css:2199` | Scene card > "Duration" | `refract-sc-hide-duration` |
| `css/03_cards.css:2203` | Scene card > "O count" | `refract-sc-hide-ocount` |
| `css/03_cards.css:2206` | Scene card > "Tag count" | `refract-sc-hide-tagcount` |
| `css/03_cards.css:2212` | Scene card > "Date" (Classic only) | `refract-sc-hide-date` |
| `css/03_cards.css:2215` | Scene card > "Resolution" (Classic only) | `refract-sc-hide-resolution` |
| `css/03_cards.css:2221` | Scene card > "Description" (Classic only) | `refract-sc-hide-details` |
| `css/03_cards.css:2226` | Scene card > "Title" | `refract-sc-hide-title` |
| `css/03_cards.css:2232` | Performer card > "Rank badge" | `refract-pc-hide-rank` |
| `css/03_cards.css:2243` | Performer card > "Stat pills" | `refract-pc-hide-stats` |
| `css/03_cards.css:2365` | Performer card > "Country" | `refract-pc-hide-country` |
| `css/03_cards.css:2253` | Performer card > Country as Name or Flag | `refract.pcCountryMode` |

16 rows.

---

## MODE

| where | mode | why the surface differs |
|---|---|---|
| `css/07_scene_details.css:59` | the panel's own collapse chevron | the user collapsed it; the same click restores it |
| `css/07_scene_details.css:161`, `css/12_mobile.css:864,1435,1494` | below 1200px | the tab panel is restacked below the player rather than beside it, and is present at every width |
| `css/12_mobile.css:1275` | while the search field has focus | the other toolbar items collapse to make room and return on blur |
| `css/12_mobile.css:1559` | the mobile floating pager | First and Last are present on the desktop pager |
| `css/16_playing_card.css:166-196` | playing-card layout | the favourite is opacity, not display; see REPLACED |

5 rows.

---

## DEDUPE

| where | element | where the same fact is |
|---|---|---|
| `css/09_buttons.css:604` + `initFloatingPager` | the top pagination row | Stash renders an identical pager above and below the grid; the bottom one is kept and floated |
| `css/04_filters.css:1371` | the top pager, again, before the route class exists | same pair, hidden early to stop a load flash |
| `css/03_cards.css:1786` | the performer card's country string in Classic | the flag beside it carries the country name as its tooltip, inside the same link |
| `css/03_cards.css:2187` | the performer card's rating banner under `pcHideRating` | the Rating stat pill. See the note below |
| `css/08_misc_mid.css:1127` | the sticky compressed entity header | the same facts in the primary header |
| `css/08_misc_mid.css:8128` | the flag beside the country name in the performer read-out | the country name is in the same cell |
| `css/08_misc_mid.css:8134` | the imperial height line | the metric value stays |

7 rows.

**One note worth a follow-up, not a gap.** `refract.pcHideRating` is
declared `noop: true` and filtered out of the settings UI on the claim
that a performer card never renders a `.rating-banner`. Stash's
`PerformerCard.tsx` does render one when the performer is rated, and the
boot migration from the retired combined `hideCardRatings` key can set
this key to `"1"` with no control left to undo it. No capability is lost
today, because the Rating pill shows the same value, but the premise is
wrong and the key is unreachable. Left for the card lane.

---

## COSMETIC

| where | element |
|---|---|
| `css/04_filters.css:942`, `css/12_mobile.css` | the zoom-slider wrapper, which Stash renders empty outside Grid and Wall |
| `css/07_scene_details.css:728,899,2368` | webkit scrollbar chrome on the toolbar and tab strip; both still scroll |
| `css/07_scene_details.css:766,2034` | empty wrapper spans in the toolbar, with `:not(button):not(a)` so a control is never caught |
| `css/07_scene_details.css:1860` | the decorative `hr` between marker rows |
| `css/08_misc_mid.css:2604` | the page popover's Bootstrap arrow pip |
| `css/08_misc_mid.css:2642` | number-input spinners on the page-jump field; typing and the submit button remain |
| `css/12_mobile.css:1099,1216` | the page-size caret, and the search field's clear button while unfocused |
| `css/18_entity_pages.css:105` | tab-strip entries with a zero count, re-shown when the count is not zero |
| `css/18_entity_pages.css:511` | Stash's default placeholder image on a studio, tag or group with no logo (6.22 rule 1) |
| `css/08_misc_mid.css:3242` | the scene card file path, which Stash's own stylesheet already hides |
| `css/08_misc_mid.css:7645` | the performer header's expand chevron; the header is permanently expanded (settled 2026-09-01) |

11 rows.

---

## DEAD

These match nothing in this Stash and hide nothing. Worth deleting on a
tidy-up pass, not a regression.

| where | why |
|---|---|
| `css/09_buttons.css:399` | `.filter-tag-close` exists in neither Stash nor Refract |
| `css/09_buttons.css:411` | `.pagination .page-item` is react-bootstrap's `Pagination`; Stash builds its pager from `ButtonGroup` |
| `css/09_buttons.css:938,958` | `.rating-tooltip` exists nowhere |
| `css/12_mobile.css:1123` | `:has(> .btn-primary)` never matched: this Stash marks the active display mode with `.active`, not `.btn-primary`. The group was being hidden by the broader rule at `css/12_mobile.css:1887` instead. Found while fixing G10 |

4 rows.

---

## Counts

| verdict | rows |
|---|---|
| GAP, all fixed | 16 |
| REPLACED | 16 |
| SETTING | 16 |
| MODE | 5 |
| DEDUPE | 7 |
| COSMETIC | 11 |
| DEAD | 4 |
| **in scope** | **75** |

Three claims from the first pass were retracted on measurement rather
than on reading, which is the point of 10.1:

- The scene toolbar's five stars were reported as hidden with no
  equivalent. Measured: the tier chip opens them in place, 356 x 31,
  five live buttons. A disclosure, not a loss.
- `:has(> .btn-primary)` was read as the rule hiding the display-mode
  group. Measured: it matches nothing at any width, and a different rule
  was doing the hiding. Fixing the wrong rule would have changed nothing
  and looked like a fix.
- The filter sidebar carried a comment saying a restore had been tried
  and "never looked right". Measured with the hide lifted: it comes up on
  the theme's own glass with the accent chevrons, and the only thing
  wrong with it was Refract's own margin reset laying it over the grid.
  A comment is a claim, and an old claim is measurable.
