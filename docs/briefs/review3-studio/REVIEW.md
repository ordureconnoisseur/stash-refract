# Owned studio page: review, round 3

Reviewer lane `review3-studio`. Nothing in the repo was changed but this
file; nothing was deployed; nothing was written to either database. The
write guard was on for every run on both servers and every mutation it
caught is listed below.

## Rig

| Fact | Value |
|---|---|
| Stash A | the user's own, v0.31.1, behind the auth proxy at `http://localhost:9998`, `StudioDetailsPanel` door |
| Stash B | the throwaway develop build at `http://localhost:9992`, no auth proxy, disposable database, `StudioPage` door |
| Build measured | `C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256 `230306e40c49`, `DEPLOYED_FROM.txt` ends `FULL TREE 8596f2a entity-pages (overseer, v1.25.0 candidate after fix round 2) 2026-09-07 04:35, parity 50/50`. Every run also printed the harness fingerprint `cf42ddf8e881` |
| Tree parity | `refract.js`, `pages-studio/dist/refract-studio.js`, `pages-studio/dist/refract-studio.css`, `css/04_filters.css`, `css/08_misc_mid.css`, `css/10_pills_badges.css`, `css/14_light.css`, `css/18_entity_pages.css` all identical to the deployed copies with `\r` stripped from both sides. `entity-pages` is at `875d014`; the three commits past `8596f2a` are docs only and touch none of these files |
| Dev plugins | the six lanes' dev plugins named in the ledger are GONE from `C:\Users\ethork\.stash\plugins\`. This is the first round measured without `refract-studio-dev` and `aaa-refract-studio-dev-css` loading beside the theme |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9245, `PROBE_LANE=review3-studio`. Nothing else was changed in either file |
| Prescripts, every run, in order | `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`, one seed (`pre-ownStudioPage-on.js` or `-off.js`), then any extra |
| Studios on A | 464 Brazzers (21 children, 12 own), 458 TeamSkeet (73 children, 0 own), 505 Anal Vids (1 alias), 515 ManyVids (64 own against 1,655 across 52 sites), 756 1By-Day (a child), 49 Lez Poo, 50 SG-Video, 347 OnlyFans, 1839 lilijunex, 4 Brazzers Exxtra |
| Studios on B | 1 Meridian Pictures, 23 Ferrule Group (20 children, 0 own, lands on childstudios), 30 (empty in every direction), 46 SG-Reels, 47 One By Day (2 tags, 2 aliases, a 589-character description) |

**Neither server holds a preview key.** After every run,
`{ configuration { ui } }` on A holds 52 `refract.*` keys and not one is an
`own*Page`, a `webgl*` or `studioPageDevMount`; on B the `refract` object is
empty. Nothing here put one back. The guard swallowed one `ConfigurePlugin`
from stash-tv per load on A, and the four mutations named in section 6.

---

## 1. Verdict

All eight of round 2's findings are closed on the deployed build, most of
them to the fix lane's own decimals, and both doors now answer the same
click the same way; determinism, focus, keybinds, the resize sweep in both
directions, modes, hover and the guarded writes all behave, and no run on
either server produced a console error. On that evidence the switch is safe
to ship as the default in everything the last two rounds were looking at.
What would embarrass the author first is not a pixel: the band's Auto tag
button fires Stash's irreversible `MetadataAutoTag` straight off the click,
where Stash's own page labels the same button `Auto tag...` and puts a
modal in front of it saying the process cannot be undone, and the tag lane
already found and fixed exactly this in `pages-tag/src/tag/ActionBar.tsx`
with a comment naming the fault; second is the same row in light mode,
where hovering Auto tag takes its label to white on a pale lavender ground
at 1.35 to 1.40 to 1 across three accents.

---

## 2. Re-verification of round 2

Round-2 review: `docs/briefs/review2-studio/REVIEW.md`. Fix lane:
`docs/briefs/studio-fixes-2/BUILD_LOG.md`. My own numbers, taken on the
deployed build, with no dev plugin present.

| Round 2 | Status | What I measured |
|---|---|---|
| **N1** action row lost its ground in dark; Auto tag shipped `blur(14px)` | **Closed, and wider than the fix claimed** | 464 at 1600. Dark, resting: all three buttons on `rgba(0,0,0,0.45)` under a glaze (Edit and Auto tag `rgba(168,85,247,0.12)`, Delete `rgba(239,68,68,0.14)`), `backdrop-filter: none` on all three. Light, resting: all three on `rgba(255,255,255,0.72)` under the same glazes. Hover with a real pointer on each button in turn: dark and light both keep the base and go to accent 0.22 (Delete danger 0.24), no blur, and light Delete now hovers on the white base rather than the dark one. **Zero elements with a `backdrop-filter` anywhere in the band** in five conditions: dark, light, lite dark, lite light, and `prefers-reduced-transparency: reduce`. The exception list now wins where it says it wins. |
| **N2** eight size and weight pairs on a studio with an alias | **Closed** | 505 (one alias), 1600, dark and light, every visible text leaf in `.refract-sr`. Grouped the way round 2 grouped them (size and weight): **7** pairs, identical in both modes, 28/600, 17.5/600, 12.88/400, 12.25/600, 12.25/400, 11.2/500, 10.08/600. `.refract-sr-kin-more` is now 11.20/500 beside `.refract-sr-alias-chip` at 11.20/500, so the pair the review found is gone. 464 measures the same 7. |
| **N3** the wide scope was unreachable on a content-less network | **Closed, on both doors** | A, `/studios/458`: `.refract-sr-scope` 1, `body.refract-sr-has-scope` true, segments `This studio / 0 scenes` and `With all 73 sites / 1.1K scenes`, band `[27, 76.8, 1546, 298.5]`, which is the lane's number to the decimal. Clicking the wide segment: path `/studios/458/childstudios` to `/studios/458/scenes`, `#showSubContent` absent to present and **checked**, `data-scope` `own` to `all`, tab strip from one visible tab to `Scenes 1.1K` / `Performers 279` / `Subsidiary Studios 73`, 0 cards to **40**, a `window` marker written before the click survived it, and the value was still `all` three seconds later. Zero errors. B, `/studios/23` (20 children, 0 own), which round 2 measured at scope 0: scope 1, `With all 20 sites / 12 scenes`, and the click lands on `/studios/23/scenes` with 12 cards and three visible tabs. |
| **N4** the network grid restated the tab that lists the same studios | **Closed** | 1600 dark. `/studios/458` (opens on childstudios): `.refract-sr-kin-cell` **0**, band 298.5. `/studios/464/childstudios`: cells **0**, band **213.8**. `/studios/464/scenes`: cells 12, band 418.4. All three are the fix lane's own numbers. The guard also travels: after the wide-scope forward on 458 the page is on `scenes` and the grid is back, 12 cells, band 442.2. |
| **N5** the scope printed a number the tab strip abbreviated | **Closed** | 515 at 1600 dark: `With all 52 sites` / **`1.7K scenes`** against `Scenes1.7K` in the strip below. Narrow reads `64 scenes` against `Scenes64`. Clicking through and back moves `aria-pressed`, `data-scope`, `#showSubContent` and all three tab counts, and both formats stay in step. |
| **N6** two chip recipes in one band | **Closed, including the rendered ink** | B 47, 1600, dark and light. Alias chip and tag chip now agree on every box property: height 24, fill `rgba(255,255,255,0.05)` in dark and `rgba(0,0,0,0.067)` in light, padding `0px 10px`, radius 9999px, border `1px` at the same colour, 11.20/500, margin 0. The one remaining difference is `line-height` (16.8 on the alias, 11.2 on the tag), which the fix log flagged itself, and it does not move the ink: scanning the rendered ink rows against the pill, a descender-free alias chip ("OBD") and a descender-free tag chip ("Archive") both put their cap band at rows 8 to 15 of a 24px box. Same recipe, same ink. |
| **N7** the description clamped with no way to read the rest | **Closed** | B 47, dark. 1600 and 807: clamp 6, scroll 126 / client 126, no control, which is the control's own test refusing to draw over nothing. 600: clamp 4, 168 / 84, `More` appears, opens to 168 with `aria-expanded` true and `Less`, and closes back to 84. 390: clamp 4, 294 / 84, opens to **294**, band 517 to 727 and back, which is the lane's 210px delta exactly. No horizontal overflow at any width, zero errors. The touch floor holds: the control's hit area walks out to **44 by 44** at both 600 and 390, and the elements just past all four edges are the paragraph, a tile label, the band and the details row, none of them a control. |
| **N8** edit returned differently through the two doors | **Closed** | Click Edit, then Cancel, 1600 dark, zero errors on every leg. A 464: band 1 / owned true / 6 tabs, then band 0 / owned false / Stash's header `block` / 19 inputs, then band 1, owned true, 12 kin cells, scope 1, and still there 2.5s later. B 1: identical shape, and where round 2 measured `band 0, owned false, header still shown` after Cancel it now reads band 1, owned true, header absent, 12 kin cells, scope 1, and holds. |

**Tally: eight of eight closed.** None regressed anything else that I could
find; the regression sweep is in section 5.

---

## 3. Round-1 spot checks

Re-run by round 1's own steps and numbers, on the deployed build.

| Round 1 | Status | What I measured |
|---|---|---|
| **F1** switch inert on every released Stash | **Still closed** | A: `body.refract-owned-studio` true, one `.refract-sr`, one `.refract-sr-host`, zero `.detail-item`, and two console lines, `owns /studios/464` and `mounted through StudioDetailsPanel, because StudioPage is not a patch point on this Stash`. B: one line, `mounted through StudioPage`, and zero hosts. Exactly one door per Stash. |
| **F2** scope control inert on Subsidiary Studios | **Still closed, with N3's exception** | `/studios/464/childstudios`: scope 0, no `#showSubContent`, `refract-sr-has-scope` false. `/studios/756`: scope 0 everywhere. The control is now drawn on `childstudios` only where every narrow count is zero and a wide one is not, which is N3's ruling. |
| **F3** kin cells and "Part of" were full page loads | **Still closed** | A 464, a marker written before the click survives it: `/studios/464/scenes` to `/studios/4/scenes`, Brazzers to Brazzers Exxtra, kin 12 to 0. Browser back and forward both work in app. A 756 "Part of" goes to `/studios/470/childstudios` in router (kin 0 there is N4's guard, not a loss). |
| **F4** tab strip 15.7px left of the content edge | **Still closed at every width and through a resize** | 464, first visible tab x against the action row's x, computed `padding: 2.8px 2.8px 2.8px 18.5px` throughout: 1600 45.5/45.5, 390 45.5/45.5, and 45.5/45.5 after resizing 1600 to 390 and after resizing 390 to 1600. `scrollLeft` 0 at every step. Same on B at both ends of the resize. |
| **F5** empty read-out plate drawn as a 224 by 2 hairline | **Still closed** | Every element in the band on A 49, A 50 and B 46 was scanned for a box thinner than 4px on either axis and longer than 20 on the other: **none**. The band's children on a sparse studio are `refract-sr-fill`, `refract-sr-title`, `refract-sr-head` and nothing else. Tile counts and band heights match the fix lane exactly: 49 `[.., 184]` 0 tiles, 50 `[.., 137.4]` 0, 347 `[.., 199.6]` 1, 1839 `[.., 283.7]` 2, B 30 `[.., 199.6]` 1, B 46 `[.., 137.4]` 0. |
| **F6** light plus yellow, active tab label 2.89:1 | **Still closed** | Rendered pixels, accent and mode both pinned through the prescript, ground = the modal colour inside the tab's own box, ink = the computed colour: yellow **9.56**, green **7.55**. Those are round 2's two endpoints to the hundredth, so the eight-accent table it took holds. |
| **F7** three controls under the 44px floor at 390 | **Still closed** | Hit heights by walking `elementsFromPoint` out from each centre. At 390: Stash ID pill **45** (box 73.1 by 20), network disclosure **44** (box 53.6 by 16.8), each rating star **44** (box 17.5 by 44). At 1600 the same three read 20, 18 and 22. The element just past each edge is a container, never another control; a star's right neighbour is the next star, which is what a five-star row is. |
| **F8** eyebrow at two weights, eight size/weight pairs | **Still closed, and now closed on the alias case too** | See N2 above. |
| **F9** collapse chevron dropped | **Still closed by ruling** | `DESIGN_SYSTEM.md` section 8 carries the extension to every owned page, user-confirmed 2026-09-07. Confirmed on the live page from the other side: with the switch off Stash's `.expand-collapse` button is present in the header; with it on the header is not rendered. It still does not name the 38.9px, which is round 2's remaining note and not a defect. |
| **F10** four minors | **All four unchanged, as the fix lane said** | Network eyebrow still reads "The network, by what each site holds". Scope segments still 154/154 at 1600 and 133.3/158.8 at 390. Nine elements in the band still transition under `prefers-reduced-motion: reduce`, and they are the same nine (Stash's three `.btn` and the three `minimal` dropdown toggles with their glyphs), from 26 without the query. "Stash IDs" is still plural over a single pill. |

---

## 4. New findings, ranked by how often a user would hit them

### R1. Auto tag fires an irreversible library mutation with no confirmation

**Steps.** `/studios/464`, owned page on, 1600x1000, dark. Click **Auto
tag** in the band. Then the same page with `refract.ownStudioPage = "0"`,
clicking **Auto tag...** in Stash's own header.

**What happened.**

| | owned page | switch off (Stash's own page) |
|---|---|---|
| label | `Auto tag` | `Auto tag...` |
| accessible name | `Auto tag` | `Auto tag...` |
| after the click | **`MetadataAutoTag {"input":{"studios":["464"]}}` on the wire, swallowed by the guard**; `.modal-dialog` count 0 | zero mutations; a modal reading "Auto tag content based on file paths. This will attempt to match your content against existing metadata. This process cannot be undone and may produce incorrect..." |

The guard swallowed the mutation, so nothing was written, and that is the
only reason this is a report rather than an incident. On a real browser the
first click runs it.

**What should happen.** The confirmation Stash puts there, under the label
Stash gives it. This is not a judgement call and it is not new to the
project: `pages-tag/src/tag/ActionBar.tsx` carries the fix with a comment
that describes this exact fault in this exact shape, including the
ellipsis: "Auto tag rewrites metadata across the library from file paths,
cannot be undone, and can match the wrong thing. Stash therefore confirms
it first and labels the button with an ellipsis to say so. This page fired
the mutation straight off the click and dropped the ellipsis, so the label
was honest about a dialog that did not exist and the safeguard was gone."
Grepping the deployed bundles for "cannot be undone": `refract-tag.js` 1,
`refract-studio.js` **0**, `refract-pages.js` **0**, `refract-group.js` 0
(the group page renders no Auto tag button at all). So the tag page is the
only one of the four that confirms.

**Rule.** P4, "Restyle, never reimplement. Stash owns behaviour and state
... The moment Refract owns a piece of state, it owns every bug in it
forever": the bundle reimplemented the action and lost the half of it that
was a safeguard. P6 in effect, since the confirmation Stash offered before
is not reachable after. And 6.21, because the label the owned page prints
is now the accurate one for a behaviour nobody would want.

**Frequency.** Every studio page, every load, both doors, both modes:
2,401 of 2,401 here. How often it is *clicked* is another matter, but the
cost of the first accidental click is a metadata pass across the library
that cannot be undone.

**Fix.** Build, and it is a copy: `ActionBar.tsx` already imports
`AlertModal` and already routes Delete through it, and
`pages-tag/src/tag/ActionBar.tsx` has the message ids, the English
fallback, the `AutoTagWarning` component and the label. The performer page
needs the same and is another lane's.

---

### R2. The Auto tag label goes white on a pale ground on hover, in light

**Steps.** `/studios/464`, owned page on, 1600x1000, **light**. Move a real
pointer onto Auto tag.

**What happened.** Resting, the button is `rgba(0,0,0,0.88)` ink on
`rgba(255,255,255,0.72)` plus a 0.08 accent glaze: fine, and round 2
measured it at 14.95. On hover the ground stays pale (the bundle's own
light hover arm, `rgba(255,255,255,0.72)` plus accent 0.22) and the ink
goes to `rgb(255,255,255)`. Rendered pixels, ground = the modal colour
inside the button's own box, ink = the brightest rendered pixel, which is
`(255,254,255)`:

| accent | ground | contrast |
|---|---|---|
| purple (default) | `(231, 210, 250)` | **1.40** |
| yellow | `(234, 220, 200)` | **1.35** |
| blue | `(207, 221, 251)` | **1.36** |

Edit and Delete escape: their light hover inks are the dark accent and the
dark danger ink. Only the secondary is caught.

**Why, measured rather than read.** Walking all 17 sheets (10,671 rules, 0
unreadable) for every rule that sets `color` and matches the hovered
button, the winner is `08_misc_mid.css:1363`,
`body.stash-liquid-glass .details-edit .btn.btn-secondary:hover:not(:disabled)`
at (0,6,1) with `color: #fff !important`. It is a hard-coded white with no
light arm. `cascade.css` took over the resting and hover **background** in
both modes for exactly this row and never took the **ink**, so the row is
half the bundle's and half the theme's, and the half it did not take is the
half that needed a mode.

**Not only this surface, but most visible here.** The same rule catches
Stash's own edit rows: with the switch off, the edit form's "Set image..."
is a `.btn-secondary` on `rgba(255,255,255,0.55)` and will hover the same
way. The difference is that on the owned page the control sits in the
resting view of every studio page, not behind an Edit click.

**What should happen.** The light arm of the row's own hover rule sets the
ink alongside the ground, the same way its resting light arm already sets
Delete's. `--text` is the value the resting arm uses and the value 6.5's
hover step describes ("text to `--text`").

**Rule.** 3.9 and 10.3's "checked as a CONTRAST NUMBER against the surface
behind it ... not by eye"; 6.5's hover recipe; and 10.3's "the computed
style matches the intent, not just that the rule shipped", which is the
same fault N1 was about, one property along in the same file.

**Frequency.** Every studio page in light mode, on hover, at any width with
a pointer. Accent-independent.

**Fix.** Build, one declaration in `cascade.css`'s light hover arm.

---

### R3. Both text disclosures lose contrast on hover in light, and the round-2 fix added the second one

**Steps.** `/studios/464`, 1600x1000, **light**. Move a real pointer onto
"All 21 sites".

**What happened.** `.refract-sr-kin-more` and `.refract-sr-more` share one
rule (`studio.css:689`): `color: var(--accent-bright)` on hover.

| | rest | hover |
|---|---|---|
| dark | `rgb(192,132,252)` | `rgb(192,132,252)`, no change, underline only |
| light | `color(srgb 0.317 0.11 0.505)` = `rgb(81,28,129)` | `rgb(168,85,247)` |

Rendered pixels against the band's own ground `(254,254,254)`: **11.36 at
rest, 3.92 on hover**. The hover takes a control that clears the floor
comfortably to below it, in the only mode where the two tokens differ.

**This is an open ledger row, and it now has a number and a second
instance.** The row ("The reveal control's hover is a no-op in `pages/` and
`pages-studio/`") is half right: in dark the ink genuinely does not move,
and in light it moves the wrong way. The row predicted "1.39 to 2.51:1 on a
pale plate" from 14_light's note; on the band's white ground it is 3.92,
still under 4.5. The part the row cannot know is that the round-2 fix for
N7 gave the new description disclosure the same class-pair rule
(`studio.css:676` and `689` list both selectors together), so the surface
now has two controls with this hover instead of one.

**What should happen.** The house glaze the tag and group pages took in
their round-2 pass: `--accent-tint` under an unchanged `--accent-ink`.

**Rule.** 3.9, and 10.3's light-mode contrast line.

**Frequency.** Every studio with children (221 here) for the network
disclosure, plus every studio whose description overflows the clamp, in
light, on hover.

**Fix.** Design ruling already made on two sibling pages; then one rule.

---

### R4. Three controls in the tab order have no accessible name

**Steps.** `/studios/464`, 1600x1000. Read Chrome's accessibility tree for
every button and link in the band (`PROBE_AX_SEL`).

**What happened.** Of 29 focus stops, three announce as `button` with an
empty name: the link, Twitter and Instagram dropdown toggles beside the
studio name (`minimal link dropdown-toggle btn btn-primary` and its two
siblings). They carry no text, no `title` and no `aria-label`. The rating
stars announce as five buttons all named `0`.

**Not this lane's, and I checked.** With the switch off, Stash's own header
gives the same three toggles empty names and the same five `0` stars, so
both are Stash's components as Stash names them. What makes it visible here
is that the band **does** name its own icon buttons ("Add to favourites",
"Mark as organised", where Stash's stock page gives "" and "Organized") and
its own Stash ID link ("stashdb.org", where Stash's announces the raw UUID
`eec95cdd-...`). So the surface already sets a higher bar than the two
controls it inherited unchanged.

**Frequency.** Every studio with an external link, which is most of them.

**Fix.** Ledger, not a lane fix: the toggles are Stash's `ExternalLinkButtons`
and a `title` on them is a change to Stash's component, not to Refract's
band. Recorded here because a reviewer will find it and needs to know it
was seen and attributed.

---

## 5. What passed, so the fix lane does not re-verify it

**Determinism.** Five cold loads of `/studios/464` at 1600 dark returned
identical numbers every time: one `.refract-sr`, one host, band
`[27, 76.8, 1546, 418.4]`, 1,190 nodes under `#studio-page`, zero
`backdrop-filter` in the band, zero errors, one swallowed write.

**No leaks over five round trips.** Clicking a kin cell to `/studios/4` and
`history.back()` five times: exactly one `.refract-sr`, one host and one
band at every one of the eleven snapshots, node counts 1,190 and 5,120
alternating with no drift, `refract-owned-studio` true throughout, zero
errors, and exactly one host in the document at the end.

**The resize sweep, both directions, both doors.** 1600 to 390 and 390 to
1600 with a settle after each, on A 464 and B 1. At the settling width the
band, the tab strip (first visible tab at 45.5 against a content edge at
45.5, `scrollLeft` 0), the kin count, the scope control and the node count
all read what a cold load at that width reads. No horizontal overflow at
any step (`scrollWidth` equals `clientWidth` at 390, 844 and 1600). Nothing
froze across the breakpoint in either direction.

**Widths.** 464 at 390: band `[27, 12, 336, 610]`, six kin cells visible of
twelve with the disclosure still reaching all 21 (the 768 rule), stars
17.5 by 44, scope segments 133.3 and 158.8, 1,190 nodes.

**Modes.** Base `.refract-sr-blur` `blur(52px) saturate(1.18)` at opacity
0.55. `prefers-reduced-transparency: reduce`: `filter: none`, opacity 0.12.
Lite: `display: none`. `prefers-reduced-motion: reduce`: 26 transitioning
elements to 9, and the nine are Stash's own. In every one of those, and in
lite light, the action row keeps its composite ground and the band carries
no backdrop filter.

**Focus and tab order.** 29 focusable controls in the band with focus
emulation on and a real Tab pressed first. All 29 change on focus and all
29 take the house ring `outline: rgb(192,132,252) solid 2px`, with the
favourite and organised buttons adding `box-shadow 0 0 0 2px
rgba(168,85,247,0.15)`. **Zero controls without a ring.** DOM order is
favourite, organised, the three link dropdowns, the five stars, the two
scope segments, the Stash ID pill, the network disclosure, twelve kin
cells, then Edit, Auto tag, Delete: round 2's order exactly, so none of the
eight fixes moved a tab stop.

**Keyboard, with real key presses.** `f` fires exactly one
`StudioUpdate {id: "464", favorite: true}`. `r` then `3` fires exactly one
`StudioUpdate {id: "464", rating100: 60}`. `3` alone fires nothing. `e`
opens Stash's edit form and the band goes. Every write was swallowed and
the band was intact afterwards.

**Guarded writes.** Across every run on A the guard swallowed one
`ConfigurePlugin` from stash-tv per load, plus exactly the four mutations
the clicks and keys asked for (`StudioUpdate` favorite, `StudioUpdate`
rating100, `MetadataAutoTag`, and nothing on the bare `3`). Nothing reached
either database and both servers read the same values afterwards.

**Switch off.** A 464: owned false, zero `.refract-sr`, zero hosts, Stash's
header `block`, two `.detail-item`, the theme's own `.refract-scope` proxy
and `body.refract-has-scope`, 1,144 nodes, first tab at 45.5. B 47: owned
false, header shown, three detail items, 531 nodes. No `[refract-studio]`
console line on either, zero errors. Both are round 2's numbers.

**Hover, with a real pointer through CDP.** Kin cell fill
`rgba(20,20,24,0.74)` at rest to `rgba(24,22,28,0.86)` under the pointer.
The quietened rating control opacity 0.4 to 1 on hover of
`.refract-sr-quality`. Both confirmed against a no-hover run in the same
batch.

**Coexistence.** With `refract.webglEntityGrids` and
`refract.webglSceneGrid` on beside the owned studio page, 464 at 1600 dark:
band `[27, 76.8, 1546, 418.4]` unchanged, scope 1, 12 kin cells, tab strip
flush, 493 nodes against 1,190 (the canvas grid replacing the DOM cards),
zero errors.

**Sparse and empty.** A 49, A 50, A 347, A 1839, B 30, B 46 all match the
fix lane's table exactly, and 49's one-line description draws no
disclosure, which is the control's own clipped test working.

**Voice.** No em dashes and no emoji in the deployed `refract-studio.js` or
`refract-studio.css`. Sentence case, British English, plain nouns and
verbs. The one voice divergence I found is R1's dropped ellipsis, and it is
there because the dialog is missing, not the other way round.

---

## 6. The open ledger

`docs/briefs/owned-pages/LEDGER.md`, rows that name or touch this surface.

| Row | Still true | Evidence |
|---|---|---|
| The studio page's scope control wants the tag page's `data-refract-other-scope` marker | **Yes, though N3 covered the case it was raised for** | `pages-studio/dist/refract-studio.js` contains no `other-scope` marker; `pages-tag/dist/refract-tag.js` has one; the CSS exception at `18_entity_pages.css:129` is still keyed on `.tag-tabs`. N3's fix answers the same hole a different way on `childstudios` only. The latent case remains: a studio that lands on a CONTENT tab and has a destination empty at narrow scope and non-empty at wide would still have that tab hidden. I could not demonstrate it here: on 464, Galleries, Images and Groups are zero at both scopes, so the hidden tabs are correctly hidden. |
| The reveal control's hover is a no-op in `pages/` and `pages-studio/` | **Yes, and it is worse than a no-op in light** | See R3. Dark 11.36 has no hover change at all; light goes 11.36 to **3.92** in rendered pixels. The round-2 fix gave the same rule to the new description disclosure, so the row now covers two controls on this surface. |
| One veil token for the four bands | **Yes** | `pages-studio/src/styles/studio.css` still declares `--refract-sr-veil-rgb` beside three identical siblings in other bundles. |
| The owned pages disagree about how a hand-over ends | **Narrower now** | The studio page took `useHandBack.ts` verbatim in round 2 (N8), so it is the fourth verbatim copy of that file rather than a surface that took neither. The row's own words ("the fourth copy is the moment to write it") are now literally due. |
| Two tokens for the foundations (`--danger-tint`, an ink counterpart to `--scrim-rgb`) | **Yes, at the count the row already carries** | `cascade.css` writes four danger glaze literals (0.14 dark, 0.14 light, 0.24 dark hover, 0.24 light hover) plus a 0.4 rim, which is what the row was updated to say. |
| The owned pages disagree on the weight of a text disclosure | **Yes** | Studio's More/Less and network disclosure are `--fs-sm` at 500; group's `.refract-gr-more` is 600. Neither is wrong on its own surface. |
| Rig additions from the reviewers (PROBE_HOVER, PROBE_MEDIA, `Storage.prototype` seeding) | **CLOSED for the probe half** | The shared `tools/measure/probe.js` now carries `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_RESIZE`, `PROBE_DRAG`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_AX_SEL` and `PROBE_DPR`. This round used it with **no** change except the port, which is the first round in this lane that did not rewrite those twenty lines. |
| Zero-count destinations on an empty entity (T6) | **Struck for the studio page, as round 2 said** | B 30, empty in every direction, keeps all six tabs with the switch on and off. |
| Six lanes' dev plugins are live on this Stash | **CLOSED** | None of the six is in `C:\Users\ethork\.stash\plugins\`. `refract-studio-dev/dev-seed.js`, which was setting `refract.ownStudioPage = "1"` in every real browser, is gone with them. |

Two things I would add to the ledger rather than to a fix list:

- **The theme's edit form has a light-mode ink problem on the surface the
  Edit button hands to.** With the switch off on 464, clicking Edit gives a
  `.details-edit` row whose Save button computes `color:
  rgba(74, 222, 128, 0.45)` over `background-color: rgba(34, 197, 94, 0.06)`
  on a near-white page. I did not composite that in rendered pixels, so I
  am not quoting a ratio, but a 45 per cent green ink on a 6 per cent green
  fill over white is not going to clear 4.5. Present with the switch off,
  so it is the theme's and shared with every entity page's edit form. Same
  block as R2's `#fff` hover.
- **R4**, the three unnamed dropdown toggles and the five `0` stars,
  inherited from Stash, measured on both switch states.

---

## 7. What I could not exercise, and why

- **Custom fields.** No studio on either server has any, so `ExtensionSlot`
  and Stash's `CustomFields` inside the plate were never rendered.
- **A favourited or rated studio.** None on A is favourited; the keybind
  writes are guarded, so the band was never seen in either state.
  `is-unrated` and `opacity: 0.4` were confirmed on the unrated path only.
- **Tags on the user's own library.** Zero of 2,401 studios carry tags.
  Everything in N6's re-verification is measured on the develop fixture.
- **Save from the edit form.** Cancel was used on both doors; Save writes,
  and the guard would have made the result a lie about what Stash did.
- **Auto tag actually running.** R1 is measured as "the mutation went on
  the wire with no dialog in front of it", read out of the guard's swallow
  log. I did not let it reach the server, which is the whole point of the
  guard.
- **Real touch input.** The 44px numbers are hit-test geometry taken with
  `elementsFromPoint`; no phone was used.
- **A Stash with neither door.** `watchForNoDoor`'s warning path cannot be
  reached on either server here.
- **The eight-accent light table in full.** I re-measured the two endpoints
  round 2 reported (green 7.55, yellow 9.56) rather than all eight, on the
  grounds that matching both ends to the hundredth is good evidence the
  middle six did not move.
