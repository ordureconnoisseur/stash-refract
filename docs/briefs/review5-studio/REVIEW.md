# Owned studio page: review, round 5, the release gate

Reviewer lane `review5-studio`. Nothing in the repo was changed but this file;
nothing was deployed; nothing was written to either database. The write guard
was on for every run on both servers and every mutation it caught is listed
below.

This is the round where the switch is ON BY DEFAULT, so every primary run
carries NO seed: `pre-clear.js` strips any carried-over key and the page boots
with `refract.ownStudioPage` genuinely unset. The `-off` seed is used only for
the 1.24 comparison and the `-on` seed only to prove an explicit `"1"` behaves
like an absent key.

## 1. Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998`, REAL database, `StudioDetailsPanel` door |
| Stash B | the throwaway develop build at `http://localhost:9992`, no auth proxy, disposable database, `StudioPage` door |
| Build measured | `C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256 `1dfcb951511c` with carriage returns stripped, `DEPLOYED_FROM.txt` ending `FULL TREE e95e56f entity-pages (overseer, v1.25.0 candidate, inventory complete, defaults on) 2026-09-12 10:33, parity 50/50`. Harness fingerprint `17f0074e7687` on both servers |
| Tree parity | `refract.js`, `refract.yml`, `pages-studio/dist/refract-studio.js`, `pages-studio/dist/refract-studio.css`, `pages/dist/refract-pages.js`, `pages/dist/refract-pages.css`, `css/01_tokens.css`, `css/04_filters.css`, `css/08_misc_mid.css`, `css/10_pills_badges.css`, `css/14_light.css` and `css/18_entity_pages.css` are all identical to the deployed copies with `\r` stripped from both sides. `refract.yml` reads `version: 1.25.0` |
| Branch drift during the review | `entity-pages` moved from `e95e56f` to `1ffc9fa` mid-run. The only change is `docs/briefs/review5-settings/REVIEW.md`, 572 added lines and nothing else, so the deployed tree is still this branch's and every number below is from one build |
| Plugins present | no dev plugin of any lane is in `C:\Users\ethork\.stash\plugins\`. `advancedRating`, `Ascension`, `performerSource`, `refract-cards`, `stashScribe` and the rest of the user's set are |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9245, plus `tools/measure/entity/`. `PROBE_LANE=review5-studio`. Nothing else was changed in either file and nothing was added to them |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`, then a seed ONLY where the table says so |
| Studios on A | 464 Brazzers, 458 TeamSkeet (Network), 505 Anal Vids, 515 ManyVids, 756 1By-Day, 49 Lez Poo, 50 SG-Video, 347 OnlyFans, 1839 lilijunex, and 171 Vixen, which is the one RATED studio on this instance and closes a round-4 gap |
| Studios on B | 1 Meridian Pictures, 23 Ferrule Group, 30 (empty in every direction), 46 SG-Reels, 47 One By Day |

**Band boxes in this report are `.refract-sr-band`**, which is what rounds 2
through 4 quoted. `.refract-sr` is the wrapper 15px outside it on each side on
door A; on door B `.refract-sr` wraps the tab body as well, so a height read off
it there is the whole page and not the band. Two measurements in my own first
pass were wrong for exactly that reason and are corrected below.

**Neither server holds a preview key, before or after.** `{ configuration { ui } }`
on A holds 52 `refract.*` keys, named in full, and not one is an `own*Page`, a
`webgl*` or a `studioPageDevMount`; `refract.accent` and `refract.lightMode`
are untouched. On B the `refract` object is absent entirely. The guard swallowed
one `ConfigurePlugin` from stash-tv per load on A, nothing per load on B, and
exactly the mutations the clicks and keys below asked for.

---

## 2. Verdict

Every round-4 item that was a fix is closed on the deployed build, four of them
to the fix lane's own decimals, the stranger's first load with no key set mounts
the owned page through the correct door on both servers with zero window errors
and zero console errors in every one of more than sixty runs, and nothing a
stranger can see or do on the 1.24 studio page has gone missing from the owned
one: all ten of Brazzers' external URLs come back byte-identical from the same
three dropdowns, the aliases, parent studio, description and tags all appear,
and the owned page adds a scope control, a network grid and an O count tile on
top. On that evidence the switch is safe to ship as the DEFAULT. What would
embarrass the author first is the Stash ID pill: the 1.24 page prints the
StashDB UUID as the link's own selectable text and the owned page replaces it
with the word `stashdb.org`, so the one string people copy off a studio page can
no longer be selected, only hovered for a tooltip or reconstructed from the link
address; second is that the two standing ledger rows for this page are still
exactly true, and my own run walked into one of them when `button.link.dropdown-toggle`,
a selector that works on the 1.24 page, resolved to three invisible zero-by-zero
buttons in the hidden header instead of the three real ones in the band.

---

## 3. Re-verification of round 4

Round-4 review: `docs/briefs/review4-studio/REVIEW.md`. Fix lane:
`docs/briefs/studio-fixes-4/BUILD_LOG.md`. My own numbers, taken on the deployed
build with a real pointer and real keys, no seed unless stated.

| Round 4 | My number | Status |
|---|---|---|
| **N1** the Auto tag confirmation's first tab stop was `Confirm`, so Tab then Enter ran the irreversible pass | **A 464, 1600x1000 dark, `PROBE_CLICKS="140,466"`.** Dialog 1, three paragraphs verbatim, footer still `Confirm` at x 873 then `Cancel` at 961, and **focus on open is `BUTTON.btn.btn-secondary "Cancel"`**. `PROBE_KEYS="Tab,Enter"`: modal **1**, **zero mutations**, focus walked out to `BODY`. `PROBE_KEYS="Enter"`: modal **0**, **zero mutations**, focus back on the Auto tag button. `PROBE_KEYS="Escape"`: modal 1, zero mutations, focus still on Cancel, which is Stash's `AlertModal` and unchanged. B 47 at `PROBE_CLICKS="141,526"`: the same three legs, the same answers, `ops: []` on every one | **CLOSED on both doors** |
| **N1, the Delete half the fix lane added** | **A 464 Delete at `219,466`**: footer `Delete` 883 then `Cancel` 961, **focus on open is Cancel**, Tab then Enter leaves the modal up with zero mutations, Enter alone closes it with zero mutations, focus returns to the Delete button and the route is still `/studios/464/scenes`. B 47 at `219,526`: identical. Dialog text `Delete Brazzers?` and `Delete One By Day?` | **CLOSED on both doors, both dialogs** |
| **R2** the Auto tag label went white on a pale ground on hover in light | Real pointer on the button, rendered pixels from a screenshot, ground taken as the modal colour of the rows above and below the glyph inside the button's own box. Hovered ink is `rgba(0, 0, 0, 0.88)`, not white. Purple light: rest ground `(246, 239, 253)` to **15.00**, hovered ground **`(231, 210, 250)`** to **12.41**. The hovered ground is round 4's `(231, 210, 250)` exactly and 12.41 is its 12.42 to a rounding step | **CLOSED, to the decimals** |
| **R3** both text disclosures lost contrast on hover in light | `.refract-sr-kin-more` on A 464 at 1600, purple: light **11.37 rest / 10.14 hover**, dark **7.45 / 6.70**. Round 4 read 11.36 / 10.12 and 7.45 / 6.70. `.refract-sr-more` on B 47 at 600 under B's DEFAULT orange accent: light 8.82 / 8.01, dark 8.64 / 7.48. Both boxes are identical hovered and not, so the 4px spread shadow moves nothing | **CLOSED on both controls, both modes** |
| **R4** three controls in the tab order have no accessible name | Chrome's accessibility tree over CDP, `.refract-sr button, .refract-sr a` on 464 at 1600 with a real Tab pressed first: 29 nodes, of which the three link dropdown toggles announce as `button` with an empty name and the five rating stars announce as `0`. Everything the band mints names itself: "Add to favourites", "Mark as organised", "THIS STUDIO 12 scenes", "WITH ALL 21 SITES 984 scenes", "stashdb.org" with the UUID as its description, "All 21 sites", every network cell by studio and count, "Edit", "Auto tag…", "Delete" | **Still true, still correctly filed** as Stash's own `ExternalLinkButtons` and `RatingSystem` |
| **N2** a hand-over destroys anything a plugin appended to the band and the hand-back does not give it back | A 464 with a stand-in marker appended to `.refract-sr-band`: loaded marker present, band 1, host 1, **498** nodes under `#studio-page`; in edit marker **gone**, band 0, host 0, 318 nodes, Stash's header `block`, 18 inputs; after the form's Cancel marker **still gone**, band 1, host 1, kin 12, scope 1, title Brazzers, **497** nodes, unchanged 3s later. B 47: 260, then 221, then 251. The one-node difference on A is the marker | **Still open, correctly filed on the ledger** |
| **N3** door A leaves Stash's own header in the document, hidden, and its `.details-edit` comes first | A 464: `#studio-page .detail-header` present at `display: none` with **14** buttons and links, `.details-edit` count **2**, rating star buttons **10**, `button.link.dropdown-toggle` **6** of which **3 measure 0 by 0**. B 47: header absent, 1, 5, 3. Visible focusable elements under `#studio-page` 112 with the switch on, and the band's own focus walk finds 29 stops, so nothing is announced or focusable twice and this is still not an accessibility defect. It cost me a run: `clickSel` on the unscoped selector reported NOT FOUND three times because the first three matches are the invisible copies | **Still open, correctly filed, and now with a measured victim that is not hypothetical: a probe** |
| **N4** the action row's three labels and the delete question are hardcoded English | `pages-studio/src/studio/ActionBar.tsx` still writes the literals `Auto tag&#8230;` at line 153, `"Delete " + studio.name + "?"` at 166 and `confirmButtonText="Delete"` at 168, while the warning paragraphs still go through `AUTO_TAG_MESSAGE_IDS`. Rendered: the owned dialog reads "Delete Brazzers?" and Stash's own reads "Are you sure you want to delete Brazzers?" | **Still open, correctly filed on the ledger as one pass across four pages** |

**Tally: four closed, four still open and every one of the four correctly filed
rather than dropped, nothing regressed.** The two that were fixes in
`studio-fixes-4` (N1's two dialogs, the reduced-transparency row) both reproduce
on the deployed build with my own pointer and keys.

---

## 4. The build lanes' claims, verified

| Claim | Where it was made | My number |
|---|---|---|
| Confirmations open with focus on Cancel, and Tab then Enter sends nothing, on BOTH doors | `studio-fixes-4` "After" tables | **Verified, twelve legs.** Auto tag and Delete, A and B, open / Enter / Tab+Enter. Every Tab+Enter leg: modal still up, `ops: []`. Every Enter leg: modal 0, `ops: []`, focus back on the button that opened it |
| Reduced transparency answers at 0.35, not 0.12, and nothing else moved | `studio-fixes-4`, the open ledger row | **Verified.** `PROBE_MEDIA="prefers-reduced-transparency:reduce"` on 464 at 1600: `.refract-sr-blur` `filter: none`, **`opacity: 0.35`** in both modes. Band box `[27, 76.8, 1546, 418.4]` unchanged, 0 elements with a `backdrop-filter` in the band, no overflow, 0 errors. The studio name's ink reads **14.46 dark and 14.99 light** against the fix lane's 13.32 and 14.65, and the four inks it said did not move read 6.17, 6.26, 6.16 and 15.59 dark against round 4's 6.15, 6.28, 6.15 and 15.56 |
| An unset key means ON, in the BUNDLE as well as in `refract.js` | `polish-final` ruling 1 and its section 6 handover list | **Verified in the shipped bytes.** The deployed `pages-studio/dist/refract-studio.js` contains `function ownStudioPageEnabled() { return readSetting(OWN_STUDIO_PAGE_KEY) !== "0"; }` and `readSetting` returns `null` from its `catch`, so a reader whose browser blocks site data also gets the default. Live: `lsKey: null` and the owned band mounts, on A and on B. An explicit `"1"` reads identically to unset on both doors, byte for byte across every field I measure |
| The settings copy, and nine rows checked with the keys absent | `polish-final` ruling 2 | **Verified.** `/settings?tab=interface` cold with `pre-clear.js` and no seed: the drawer summary reads "Pages and lists Refract draws" and the intro reads "They are all on. Turn one off and its 1.24 page or list comes back". Nine checkboxes, **9 of 9 checked with the key absent**, two of them disabled (Tag page, Group page). From Chrome's accessibility tree the Studio page row announces as `checkbox`, enabled, named "Studio page", described "Refract draws the studio page instead of restyling Stash's, and the two scene counts come from the page's own data instead of a second request. Stash's own details collapse and blurred background image stop applying here." That last sentence is the F9 ruling written down where the user meets it, which is the right place for it. Zero em dashes and zero emoji in the drawer's rendered text |

---

## 5. The inventory, the gate question

**Can a stranger do less on the owned page than on the 1.24 page?** Measured on
A 464 and B 47, owned against the `-off` seed in the same window size and mode.

| Item | 1.24 page | Owned page | Verdict |
|---|---|---|---|
| Studio name | `h1`, selectable | `h2.refract-sr-title`, selectable | same |
| Logo image | 1 | 1, plus the blurred wash behind the band | same, plus |
| Favourite | `button.minimal.mousetrap`, no accessible name | `.refract-sr-favourite`, accessible name "Add to favourites", fires one `StudioUpdate {favorite: true}` on a real click | **better** |
| Organised | `button.minimal.organized-button` | `.refract-sr-organised`, "Mark as organised", one `StudioUpdate {organized: true}` | **better** |
| Rating | 5 stars, `.rating-stars` at opacity 0.4 when unrated | 5 stars plus a numeric readout, `.refract-sr-quality.is-unrated` at opacity 0.4 when unrated, opacity 1 and 4 of 5 gold stars plus the readout "4" on studio 171 which is rated 80 | same, plus a readout |
| The ten external URLs | 8 + 1 + 1 in three dropdowns, and again as a `URLs:` detail item behind the collapse chevron | **the same 8 + 1 + 1, byte-identical hrefs, from the same three dropdowns**, verified by opening all three; the detail item is not redrawn | **reachable, one affordance fewer** |
| StashDB id | the UUID as the anchor's own visible text | a pill reading `stashdb.org`, `href` carrying the UUID, `title` and accessible description carrying the bare UUID | **see finding 1** |
| Aliases | `1By-Day, OBD` as one comma string | two chips, `1By-Day` and `OBD` | **better** |
| Parent studio | `Parent Studios: Meridian Pictures` | a `Part of` tile with the same link | same |
| Description | `Details:` plus the body, collapsed behind the chevron | a `Description` eyebrow plus the body, clamped to 6 lines at 1600 and 4 at 600 and 390 with a More/Less disclosure | **better, and 6.4 compliant** |
| Tags | `Tags: ArchiveRestored` | a `Tags` eyebrow plus chips that match the alias chip recipe exactly | **better** |
| Scene counts, this studio and the network | two counts, same numbers | the same two numbers, as a scope control that also drives `#showSubContent` | same, plus |
| The network of child studios | nothing | 12 cells with counts, expanding to 21 | **added** |
| O count | not drawn | an `O count` tile on 171, 347 and 1839 | **added** |
| Tabs | Scenes, Performers, Subsidiary Studios visible, Galleries / Images / Groups at `display: none` | identical, and the same six all visible on B 30 which is empty in every direction | same |
| Edit, Auto tag, Delete | Stash's `DetailsEditNavbar` | the same three, reaching Stash's own mutations, with a safer Auto tag confirmation | same, plus |
| The collapse chevron | `button.expand-collapse` | dropped by ruling, and the settings copy says so | documented |
| Custom fields | no studio on either server has any | not exercised | see section 9 |

Nothing is lost except the selectable UUID, which is finding 1.

---

## 6. New findings, ranked by how often a user would hit them

### 1. The Stash ID pill prints a hostname where the 1.24 page printed the UUID, so the id can no longer be selected

**Steps.** `/studios/464` on A, 1600x1000, dark, no key set. Read the text of
every anchor inside the header. Then `refract.ownStudioPage = "0"` and read the
same.

**What happened.**

| | owned page | switch off (1.24) |
|---|---|---|
| the `Stash IDs` tile's only child | `<a class="refract-sr-sid-pill" href="https://stashdb.org/studios/eec95cdd-9f58-4fc7-b7d1-e98786453d27" target="_blank" rel="noopener noreferrer" title="eec95cdd-9f58-4fc7-b7d1-e98786453d27">stashdb.org</a>` | the same href with the text `eec95cdd-9f58-4fc7-b7d1-e98786453d27`, plus a sibling label `StashDB` |
| visible text carrying the UUID | **none** | the UUID |
| selectable text carrying the UUID | **none** | the UUID |
| UUID otherwise reachable | `title` (a hover tooltip), the accessible `description`, and the `href` | the same, and the text |
| tile label | `Stash IDs`, plural, over one pill | `Stash IDs:`, plural, over one row |

**What should happen.** A StashDB id is a string people copy, into a scraper
config, a bug report, a forum post or a sibling instance's search box. On the
1.24 page that is a double-click and Ctrl-C. On the owned page the only paths
are a right-click "copy link address" and then deleting the
`https://stashdb.org/studios/` prefix, or reading the tooltip and typing 36
characters by hand. The pill is the better-looking answer and it reads correctly
as a readout rather than a control (6.7), so the fix is not to undo it: it is to
put the id back within reach, for instance by making the pill's own click copy
the UUID with a confirmation, or by keeping the hostname as the pill and the
UUID as a quiet `--fs-xs` line beneath it, or at minimum by making the `title`
string the thing a `::selection` can reach.

**Rule.** P6, "Moving a control behind a disclosure is a legitimate design
decision. Losing it is not. Nothing Stash could do before a redesign may become
impossible after it." A tooltip is not a disclosure a selection can enter. Also
6.7, since the plural "Stash IDs" over exactly one pill is the same tile telling
a small untruth, which round 4 filed as a minor and which is now the second
thing wrong with the same 222 by 54 box.

**Frequency.** Every user who has ever copied a Stash id, on every studio page
that has one, both doors, both modes. Low per session, and the only item in this
review where the owned page can do less than the page it replaces.

**Fix.** Design first, then a small build. One decision about where the id goes,
then one change in `pages-studio/src/studio/`, and it reaches the performer, tag
and group pills in the same shape if they made the same substitution.

### 2. Round 4's scope-segment minor is wider than 390, and it is every width below 968

**Steps.** `/studios/464`, no key set, dark, cold at each width. Measure both
`.refract-sr-scope-seg` boxes.

**What happened.** Round 4's F10 recorded "154/154 at 1600 and 133.3 / 158.8 at
390" and left it there. Every width between those two is unequal too:

| width | segment 1 | segment 2 | spread |
|---|---|---|---|
| 1600 | 154 | 154 | 0 |
| 1440 | 154 | 154 | 0 |
| 968 | 126 | **132.5** | 6.5 |
| 807 | 126 | **132.5** | 6.5 |
| 600 | 238.3 | **263.8** | 25.5 |
| 390 | 133.3 | **158.8** | 25.5 |

Both labels and both values are centred inside their own segment at every
width, so nothing is clipped and nothing overflows; the two halves of a
two-state chooser are simply different sizes, sized by their content, with the
wider label ("With all 21 sites") taking the wider half. It is the same defect
at four widths rather than one, which is what makes it worth restating: a reader
of round 4 would conclude this is a phone-only cosmetic.

**What should happen.** 6.23 gives the segmented control the floating-pill
silhouette, and a segmented control's segments are the same size or the shape
stops reading as one control with two states. The cure is a grid with equal
tracks rather than content sizing.

**Rule.** 6.23, and 3.6 on layout. Cosmetic, and it was already cosmetic.

**Frequency.** Every studio with children, at every width from 968 down, which
is every phone and every half-screen window.

**Fix.** Build, one rule.

### 3. For the ledger, not for a fix: the theme's own view minimiser does not survive an Edit hand-back either, and that is true with the switch off

**Steps.** B 47, load, count `.stash-view-wrap` and `.stash-view-trigger`, click
Edit, click the form's Cancel, wait 6s, wait 8s more. Then the same with
`refract.ownStudioPage = "0"`.

**What happened.**

| leg | switch on (unset) | switch off |
|---|---|---|
| loaded | view 1, trigger 1, 259 nodes | view 1, trigger 1, 264 nodes |
| 6s after Cancel | **view 0, trigger 0**, 251 nodes | **view 0, trigger 0**, 256 nodes |
| 14s after Cancel | still 0, 251 | still 0, 256 |

Eight nodes in each case: `div.stash-view-wrap`, `div.stash-view-panel`,
`button.stash-view-trigger`, `button.stash-view-active-ind` and two `svg` with
their `path`. **Identical with the switch off**, so this is `refract.js`'s own
injection and its own re-injection path, not the owned page's hand-back, and it
reaches the 1.24 studio page the same way. It belongs beside the existing
standby row rather than on this lane's fix list, because the mechanism is the
one that row already describes and the victim here is the theme itself.

**Rule.** The ledger row "A hand-back has to give a plugin its nodes back", read
one level out: the theme is its own first plugin.

**Frequency.** Every Edit on a studio page for every user, on both versions of
the page. The cost is one control in the list toolbar until the next navigation.

---

## 7. What passed, so the fix lane does not re-verify it

**The stranger's first load, which is the gate.** A `/studios/464`, cold, no key
set, 1600x1000 dark: `localStorage.getItem("refract.ownStudioPage")` is `null`,
one `.refract-sr`, one `.refract-sr-host`, band `[27, 76.8, 1546, 418.4]`,
title Brazzers, 12 kin cells, scope 1 at `data-scope="own"`, tabs
`Scenes12 Performers6 Subsidiary Studios21`, first visible tab at x **45.5**
against an action row at x **45.5**, `body.refract-owned-studio`, zero window
errors, zero console errors other than Apollo complaining that the guard
swallowed stash-tv's write, and the log line `[refract-studio] owns
/studios/464` followed by `mounted through StudioDetailsPanel, because
StudioPage is not a patch point on this Stash (needs newer than 0.31.1,
stashapp/stash #6967)`. B `/studios/47` the same, `host: 0` and `mounted
through StudioPage`. **One door per Stash, from an absent key, on both.**

**Determinism.** Five cold loads of 464 at 1600 dark with no seed returned byte
identical readings on every field, including the node count 497.

**Explicit `"1"` is indistinguishable from unset**, on both doors, across every
field.

**No leaks over five round trips.** Kin cell to `/studios/4` and `history.back()`
five times, then `history.forward()` and `history.back()`: exactly one
`.refract-sr`, one host and one band at every one of the thirteen snapshots,
node counts 497 and 836 alternating with no drift, a `window` marker written
before the first click alive at the end, `history.length` 3 then 4 and stable,
zero errors.

**The resize sweep, six ways.** 1600 to 390, 390 to 1600, 1600 to 390 to 1600,
390 to 1600 to 390, the full ladder down (1440, 968, 807, 600, 390) and the full
ladder up, each with a 1500ms settle after every step. At the settling width the
band box, the tab strip x, the action row x, the kin count, the scope control
and the node count all read what a cold load at that width reads, and
`scrollWidth` equals `clientWidth` on the document and on the body at every
step. **Nothing froze across any breakpoint in either direction.**

**Widths, cold, both modes.** 1600 `[.., 418.4]`, 1440 `[.., 418.4]`, 968
`[.., 472.6]`, 807 `[.., 509.1]`, 600 `[.., 553.6]`, 390 `[27, 12, 336, 610]`,
identical in dark and light and identical to round 4's and `studio-fixes-4`'s
own tables to the decimal. First tab at 45.5 at every one, zero horizontal
overflow at every one.

**Modes, all five.** Base `.refract-sr-blur` `blur(52px) saturate(1.18)` at
opacity 0.55. Reduced transparency: `filter: none`, **opacity 0.35**. Lite:
`.refract-sr-blur` `display: none` and the band falls back to an OPAQUE
`rgb(17, 17, 17)`, so nothing low-alpha is left unpinned. Reduced motion: **26
transitioning elements in the band to 9**. Light: the band box and every count
identical, and the wash is the logo's blurred image in both. **Zero elements
with a `backdrop-filter` anywhere inside `.refract-sr-band`** in all five
conditions, on both doors, at 1600 and at 390.

**Focus and tab order.** 29 focusable controls in the band, focus emulation on
and a real Tab pressed first. All 29 change on focus, all 29 match
`:focus-visible`, and all 29 take the house ring, `outline: rgb(192, 132, 252)
solid 2px`, with **zero controls without a ring and exactly one ring recipe
across all 29**. DOM order is favourite, organised, three link dropdowns, five
stars, two scope segments, the Stash ID pill, the network disclosure, twelve kin
cells, Edit, Auto tag, Delete: round 4's order unchanged, so neither fix moved a
tab stop. The hidden header's 14 controls are `display: none` and out of both the
tab order and the accessibility tree.

**Keyboard, with real key presses.** `f` fires exactly one `StudioUpdate
{id: "464", favorite: true}`. `r` then `3` fires exactly one `StudioUpdate
{rating100: 60}`. `3` alone fires nothing. `e` opens Stash's edit form, the band
goes and Stash's header returns to `block` with 18 inputs. **Enter and Space
both activate a focused scope segment**: `data-scope` flips to `all`,
`#showSubContent` checks, `aria-pressed` swaps, tabs go to `Scenes984
Performers215 Subsidiary Studios21`, and a control run with no key press leaves
all of it alone. Every write was swallowed.

**The scope control, by pointer.** Narrow to wide to narrow on 464:
`data-scope` `own`/`all`/`own`, `aria-pressed` `true,false`/`false,true`/`true,false`,
`#showSubContent` unchecked/checked/unchecked, tabs `12 6 21` to `984 215 21`
and back, card hosts 12 to 40 and back, one canvas throughout, a `window` marker
alive at the end, zero errors.

**Tabs.** Scenes to Performers to Subsidiary Studios and back: routes
`/scenes`, `/performers`, `/childstudios`, `/scenes`; kin 12, 12, **0** and
scope 1, 1, **0** on the childstudios tab, which is the guard working; the band
and host one each at every step; `history.length` stays 3 because Stash's tabs
replace rather than push, with the switch off too.

**Both disclosures, open and closed.** The network reveal on 464: 12 cells to
**21**, label "All 21 sites" to "Show the top 12", `aria-expanded` false to
true, band 418.4 to 526.8 at 1600 and 610 to **1043.7** at 390, grid
`scrollHeight` equal to `clientHeight` at every state so there is **no inner
scroll trap**, and it collapses back to the exact starting numbers. The
description reveal on B 47 at 390: clamp 4 and 294/84, opens to clamp `none` and
294/294 with the label "Less", band 517 to **727** and back, zero horizontal
overflow at every step.

**The 44px floor.** The description disclosure's hit area walks out to **44 by
44** at 600 and at 390 from a 26.7 by 16.2 box, and the elements just past all
four edges are the band, the details block, the paragraph and a tile label,
none of them a control. The favourite button's own box is **44 by 44** at 807,
600 and 390.

**Edit hand-back, both doors.** A 464: 498 nodes, then 318 in edit with Stash's
header at `block` and 18 inputs, then 497 back with band 1, host 1, kin 12,
scope 1, title Brazzers, the route untouched, and still there 3s later. B 47:
260, 221, 251. Zero errors and zero mutations on either, and the edit form's
Cancel was reached by `clickSel` on the real button after a `scrollIntoView`,
not by a synthetic event.

**Mid-session flip.** With the page mounted, writing `"0"` into the key changes
nothing on the current route, and the next navigation hands the page to Stash:
band 0, host 0, header `block`, three detail items, `body.refract-owned-studio`
gone. Writing `"1"` back and navigating returns all of it. That is exactly what
the settings row's own sentence promises, "Takes effect the next time you open a
studio", and it fires no mutation of its own.

**The type ladder.** Every visible text leaf inside `.refract-sr-band`:
**7 size and weight pairs** at 1600 on A (28.00/600, 17.50/600, 12.88/400,
12.25/600, 12.25/400, 11.20/500, 10.08/600), **7** at 390 on A, **7** at 600 on
B. Four tracking values, all from the tokenized ladder. One family, Albert Sans.
Zero em dashes and zero emoji in the rendered band, and zero of each in the
deployed `refract-studio.js` and `refract-studio.css`.

**The chip recipes.** B 47 dark, at 1600, 807, 600 and 390: the alias chip and
Stash's own tag chip agree on height 24, fill `rgba(255,255,255,0.05)`, padding
`0px 10px`, radius 9999px, border 1px `rgba(255,255,255,0.12)`, 11.2/500 and
margin 0. The `line-height` still differs, 16.8 against 11.2, which the fix log
flagged itself and which moves no ink.

**Sparse, empty and unrated.** A 49 `[.., 184]`, 50 `[.., 137.4]`, 347
`[.., 199.6]`, 1839 `[.., 283.7]`, 458 `[.., 298.5]`, 756 `[.., 248.9]`; B 30
`[.., 199.6]`, 46 `[.., 137.4]`, 1 `[.., 470.1]`, 23 `[.., 326.1]`; and 505
`[.., 453.9]` and 515 `[.., 434]`, which are new to this round. Every one is
round 4's number where round 4 had one. A studio with no logo has **no
`has-logo` class and no `.refract-sr-blur` element at all**, so the band draws no
wash and no placeholder silhouette, and the title starts at the content edge
45.5 instead of 339.5: 6.22's first rule, answered by omitting the slot. B 23,
a network with no content of its own, still gets the scope control; B 30, empty
in every direction, keeps all six tabs.

**A RATED studio, which round 4 could not reach.** A 171 Vixen at `rating100:
80`: `.refract-sr-quality` loses `is-unrated` and sits at opacity **1** instead
of 0.4, four of five stars read `star-fill-100`, the numeric readout reads `4`,
and the gold `rgb(255, 215, 0)` with fill `rgb(251, 191, 36)` is **identical
with the switch off**, so the hard-coded gold is Stash's and the owned page
reproduces rather than introduces it.

**Coexistence is now the default, not a special case.** Every run above had
`refract.webglSceneGrid` and `refract.webglEntityGrids` unset and therefore on,
so the scene list under the band is a canvas. The band's numbers are unchanged
from round 4's, which were measured with the DOM grid; the node count under
`#studio-page` is 497 where round 4 read 1,190, and 1,190 comes back in light
mode where the scene grid stands down. Zero errors in either arrangement.

**Contrast, from rendered pixels, both modes.** Network cell name 6.17 dark /
6.87 light, its count 15.59 / 15.99, the network eyebrow 6.26 / 6.94, the tile
label 6.16 / 6.87, the studio name 13.85 / 14.88. Round 4 read 6.15, 15.56,
6.28, 6.15 for the first four. One warning for the next lane: the studio name's
ground is a GRADIENT, so a modal-pixel ground over its whole box picks the flat
glyph colour instead of the background and reports **1.24:1** on a band that
actually reads 14.88. Sample the rows above the ascender and below the descender
and take a mean.

**Hover, with a real pointer.** Both disclosures change ink and gain a 4px
spread shadow without moving their boxes; the Auto tag button's ground moves
from `(246, 239, 253)` to `(231, 210, 250)` in light purple.

**Voice.** Sentence case, British English, plain nouns and verbs throughout the
band and the settings row. "Auto tagging is switched off for this studio" is
still the title on a disabled Auto tag. The three dialog paragraphs read
correctly and say the irreversible thing out loud. The one voice item is round
4's N4 and it is about words Stash owns.

---

## 8. The open ledger

`docs/briefs/owned-pages/LEDGER.md`, rows that name or touch this surface.

| Row | Still true | Evidence |
|---|---|---|
| The studio page's scope control wants the tag page's `data-refract-other-scope` marker | **Yes** | `pages-studio/dist/refract-studio.js` contains 0 occurrences, `pages-tag/dist/refract-tag.js` 1, and the CSS exception at `css/18_entity_pages.css:129` is still keyed on `.tag-tabs` |
| One veil token for the four bands | **Yes** | `--refract-sr-veil-rgb` (`pages-studio/src/styles/studio.css:131`), `--refract-tr-veil-rgb` (`pages-tag`, 25), `--refract-gr-veil-rgb` (`pages-group`, 29) and `--refract-eh-veil` (`css/18_entity_pages.css:683`) are still four declarations in four files |
| The owned studio band answers reduced transparency at 0.12 | **CLOSED** | `pages-studio/src/styles/responsive.css:260` reads `opacity: 0.35`, and the live page computes 0.35 in both modes. The row can be struck |
| The owned pages disagree about how a hand-over ends | **Yes, at five copies** | `pages/src/useHandBack.ts`, `pages-group/src/group/`, `pages-scene/src/scene/`, `pages-studio/src/studio/`, `pages-tag/src/tag/`. The count is unchanged since `studio-fixes-4` corrected it |
| A hand-back has to give a plugin its nodes back, and four pages have not been taught how | **Yes, on both doors** | Section 3, N2 and N3, re-measured. And finding 3 above adds that the theme's own `stash-view-*` injection is in the same position, on both versions of the page |
| Two tokens for the foundations (`--danger-tint`, an ink counterpart to `--scrim-rgb`) | **Yes, at the row's count** | `rgba(var(--danger-rgb)` appears 5 times in `pages-studio/src/styles/cascade.css`, 4 in `pages-tag`'s and 4 in `pages-group`'s: thirteen |
| The owned pages disagree on the weight of a text disclosure | **Yes, three against one** | `.refract-sr-more` is `--fs-sm` / 500 (`pages-studio/src/styles/studio.css:682`), `.refract-gr-more` the same (`pages-group`, 764), `.refract-tr-reveal` the same; `pages/`'s `.refract-pr-more` is `--fs-base` / 600 (`pages/src/styles/pages.css:745`). The one is another lane's |
| The labels and the delete question are hardcoded English on all four owned pages | **Yes** | Section 3, N4 |
| Three controls in the studio band's tab order have no accessible name | **Yes** | Section 3, R4, re-read from Chrome's tree |
| Six lanes' dev plugins are live on this Stash | **Still closed** | No `*-dev` directory of any lane is in `C:\Users\ethork\.stash\plugins\`, and `refract.ownStudioPage` is unset on the server and in a cold profile |
| Zero-count destinations on an empty entity (T6), struck for the studio page | **Still struck** | B 30 keeps all six tabs with the switch on and off |
| `08_misc_mid.css`'s `.details-edit .btn.btn-secondary:hover` ink at 1.00:1 in light, and the edit form's Save at 1.29:1 | Not re-measured this round | Round 4 filed both as theme rows reaching every entity page's edit form, and `studio-fixes-4` declined them for the same reason. Neither is on the band |

Two things I would add to the ledger rather than to a fix list.

- **Finding 3**, the theme's own view minimiser not returning from an Edit
  hand-back, with the reading that it is identical with the switch off and so
  belongs on the standby row rather than on any owned page's list.
- **A probe note that cost me a run and will cost the next lane one.** On door A,
  `document.querySelectorAll("button.link.dropdown-toggle")` returns SIX nodes,
  the first three of which are the hidden header's and measure 0 by 0, so
  `PROBE_ACTIONS`' `clickSel` reports `NOT FOUND` for `nth` 0, 1 and 2 and a run
  reads exactly like a page whose link dropdowns do not open. Scope every
  selector to `.refract-sr` on that door. This is N3's cost, expressed in the
  harness.

---

## 9. What I could not exercise, and why

- **A real third-party plugin anchored on a studio header.** None exists on this
  Stash. `advanced-rating-ui.js` still declares `scene` and `performer` only,
  and a sweep of `#studio-page` for a class neither Stash nor the theme mints
  finds nothing. N2 is measured with a stand-in, which is evidence about the
  mechanism and not about a victim. Finding 3 is the nearest thing to a live
  victim and the victim is the theme.
- **Custom fields.** `findStudio(id: "464") { custom_fields }` returns `{}`, and
  no studio on either server has any, so `ExtensionSlot` and Stash's
  `CustomFields` inside the plate were never rendered.
- **A FAVOURITED studio.** `findStudios(studio_filter: {favorite: true})` returns
  `count: 0` on A, and the keybind and the button writes are both guarded, so
  `aria-pressed` was never seen flipping to `true`. The guard answers
  `{"data":{}}`, which gives Apollo nothing to update the cache with, so
  `aria-pressed` reading `false` immediately after a click is the rig and not
  the control. A rated studio WAS reachable (171) and is measured above.
- **A studio with `ignore_auto_tag` set**, which is the disabled state of the
  Auto tag button and its title. `findStudios(studio_filter: {ignore_auto_tag:
  true})` returns `count: 0`.
- **Save from the edit form.** Cancel was used on both doors; Save writes, and
  the guard would have made the result a lie about what Stash did.
- **Auto tag and Delete actually running.** Both are measured as "the mutation
  did or did not go on the wire", read out of the guard's swallow log. Nothing
  reached either server. I never pressed Confirm on either dialog with focus on
  it.
- **Real touch input.** The 44px numbers are hit-test geometry from
  `elementFromPoint`; no phone was used.
- **A Stash with neither door.** `watchForNoDoor`'s warning path cannot be
  reached on either server here.
- **The eight-accent table in full.** The band was measured on A's server accent
  (purple) and on B's default (orange). Both clear every floor, and the two sets
  of hover ratios move in the same direction by the same small amount, which is
  good evidence the other six did not move. The contrast numbers that matter most
  (R2, R3) match round 4's purple readings to the hundredth.
- **`prefers-contrast` and forced colours.** Outside the five conditions P5
  names, and no lane has been asked for them.
