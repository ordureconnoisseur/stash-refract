# Owned studio page: review

Reviewer lane `review-studio`. Nothing in the repo was changed but this
file; nothing was deployed; nothing was written to the database (checked
after every run: 464, 458, 347, 1839, 756, 49, 50, 1026, 111 and 171 all
read the values they started with, and 171's `rating100: 80` was already
there).

## Rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 / 4de2351e |
| Build measured | deploy fingerprint `af8f76128f0d`, `C:\Users\ethork\.stash\plugins\refract\` |
| Deploy provenance | `DEPLOYED_FROM.txt`: `4cfc936 entity-pages (overseer, v1.25.0 FINAL CANDIDATE) 2026-09-06 20:09`, parity 50/50 |
| Probe | private copy of `probe.js` + `stamped.sh` on port 9242, `PROBE_LANE=review-studio` |
| Guards on every run | `scratchpad\pre-guard.js`, plus a lane extension naming `StudioUpdate`, `StudioDestroy`, `MetadataAutoTag`, `saveFilter`; `pre-errs.js`; `pre-logs.js` |
| Switch seeded per run | `refract.ownStudioPage`, and `refract.studioPageDevMount` where the surface had to be opened at all (see F1) |

Three capabilities were added to the private probe copy because the
review needed them and the shared one does not have them. They are
described here so a later lane can lift them: `PROBE_HOVER=<selector>`
moves a real pointer to an element's centre through
`Input.dispatchMouseEvent` (a synthetic MouseEvent does not set
`:hover`); `PROBE_KEYS=Escape,Tab,...` plus `PROBE_EXPR2=<file>` sends
real key events between two expressions; `PROBE_MEDIA=prefers-reduced-motion=reduce,...`
drives `Emulation.setEmulatedMedia`.

Studios used: 464 Brazzers (wide wordmark, 21 children, 12 own scenes
against 980), 458 TeamSkeet Network (73 children, zero own content), 347
OnlyFans (Stash's placeholder logo, no children), 1839 lilijunex (a
2.7:1 mark, no children), 756 1By-Day (a parent link), 49 Lez Poo (a
description, no logo), 50 SG-Video (the sparse case), 1026 EYE (four
populated tabs), 111 New Sensations (aliases and a 14-site network), 171
Vixen (the only rated studio in 2,401).

**One state on the server that is not mine.** `{ configuration { ui } }`
holds `refract.ownStudioPage = '1'`. It was there before my first run
(my seeds are localStorage-only and every `configureUISetting` was
swallowed), and `refract.studioPageDevMount` is NOT on the server. I have
left the key alone rather than removing it, because removing it is a
write to the user's config and it looks like the candidate's deliberate
state, but it should be a conscious decision by whoever ships: today it
means the preview switch reads as ON in the settings panel on the user's
live instance while doing nothing at all (F1).

---

## 1. Verdict

The page itself is the best-behaved owned surface I have measured: five
cold loads are byte-identical, all 29 controls carry the house focus
ring, the edit hand-off and return are clean, every guarded write fires
exactly the mutation it should and leaves the band intact, and the switch
can be flipped mid-session in both directions without a leak. It is not
safe to offer as a preview yet, for one reason that has nothing to do
with the design: **on every released Stash the switch does nothing at
all**, because the page ships behind `patch.instead("StudioPage")`, a
patch point that does not exist on v0.31.1, and the second mount that
does work is gated on a key no user interface writes. What would
embarrass the author first is a user turning the switch on, seeing the
identical page, and finding the explanation only in the browser console;
what would embarrass them second is the scope control on the Subsidiary
Studios tab, which accepts the click, lights up as pressed, and changes
nothing, on 146 of this library's 221 network studios.

---

## 2. Findings, ranked by how often a user would hit them

### F1. The switch is inert on every released Stash, and says so only in the console

**Steps.** Settings > Interface > Refract > "Owned studio page
(preview)" on. Open `/studios/464`. 1600x1000, dark.

**What happened.** The theme's patched page. `.refract-sr` absent,
`body.refract-owned-studio` absent, the theme's `.refract-scope` present,
`refract-has-scope` on the body. The only trace is one console line:
`[refract-studio] StudioPage not patchable on this Stash (needs newer
than 0.31.1, stashapp/stash #6967). The theme's patched studio page is in
use.` Measured with `localStorage["refract.ownStudioPage"] = "1"` and
`refract.studioPageDevMount` unset, which is every user's state.
`PluginApi.components` on a live studio page holds no `StudioPage`; it
holds `StudioDetailsPanel`, which the bundle also patches but gates on
`refract.studioPageDevMount`, a key `refract.js` never writes and the
settings panel never shows.

**What should happen.** A switch that cannot take effect should say so
where it is, not in the console. Either the shipping mount moves to
`StudioDetailsPanel` for this Stash (it works: everything below was
measured through it, with zero console errors and no unmount), or the
switch reports "needs a newer Stash" in the settings row and does not
pretend to be on.

**Rule.** 6.22 rule 2, absent and failed are different states and the
absent one says so; 6.21, the interface says what happened and what to
do. The switch's own copy currently promises "Draw the studio page as
Refract's own component instead of restyling Stash's", which is false on
every released Stash.

**Copy fault, confirmed.** With the development mount on, the same line
is logged and is then contradicted two lines later by
`[refract-studio] owns the studio page through StudioDetailsPanel`. The
warning states a conclusion ("the theme's patched studio page is in
use") that the bundle has not checked.

**Fix.** Build, plus one line of design copy. This is a release
decision and belongs to whoever ships 1.25.0.

---

### F2. The scope control is inert on the Subsidiary Studios tab and still reports the change

**Steps.** `/studios/464`, owned page on, 1600x1000 dark. Click the
Subsidiary Studios tab. Click "With all 21 sites / 980 scenes".

**What happened.** `aria-pressed` moves to the second segment and the
segment paints as chosen. Nothing else changes: no `#showSubContent`
exists on that tab, so the proxy has nothing to click; tab counts stay
Scenes 12 / Performers 6 / Subsidiary Studios 21 and the pane stays at 21
cards. Returning to the Scenes tab silently resets the segment to "This
studio". Same on 458 (TeamSkeet, 73 children, 0 own scenes), where
childstudios is the tab Stash opens, so the dead control is what the user
sees on first paint and the second segment reads "With all 73 sites /
1,139 scenes" with no way to reach them.

**Frequency.** 221 studios here have children; **146 of them have no own
scenes, images, galleries or performers**, so Stash lands them on
childstudios and the control is dead from first paint. On the other 75 it
is dead as soon as the user opens that tab.

**Compared with the theme.** The theme's page draws **no** scope control
on the childstudios tab, on 464 and on 458 (`.refract-scope` count 0,
`body.refract-has-scope` false). So this is a regression, not an
inherited fault.

**Cause, exactly.** `pages-studio/src/studio/useScope.ts`, `setWide`:
when `!ownTabs` it clicks Stash's input **if the element exists** and
then calls `setLocal(v)` unconditionally, so the local state flips even
when the forward never landed.

**What should happen.** Either do not render the control when
`readSwitch()` returns null, which is what the theme already does, or
refuse the click and leave the segment where it was.

**Rule.** P8, never claim knowledge or a change the theme does not have;
6.9 in words, a control that cannot say whether it succeeded.

**Fix.** Build, a few lines in `useScope.ts` plus one render guard.

---

### F3. Every network cell and the "Part of" link reloads the whole app

**Steps.** `/studios/464`, owned page, click any cell in the network
grid. Instrumented: a `window` marker set before the click, read after.

**What happened.** `performance.getEntriesByType("navigation")[0].type`
is `"navigate"`, the window marker is gone and only the sessionStorage
copy survives: a full document navigation. The whole SPA, every plugin
bundle and every GraphQL query boot again. `KinGrid.tsx:56` renders
`<a className="refract-sr-kin-cell" href={"/studios/" + k.id}>`, and
`Readout.tsx:65` renders the "Part of" parent link the same way. That is
12 cells per network studio by default and 21 with the disclosure open.

**What should happen.** React-router's `Link`, from
`PluginApi.libraries.ReactRouterDOM`, which the bundle already types in
its own `plugin-api.ts` and never uses. The group lane wrote exactly this
component for exactly this reason
(`pages-group/src/group/RouteLink.tsx`, with the anchor kept as the
degrade path) and the scene lane has its own
(`pages-scene/src/scene/Link.tsx`).

**Not a regression.** The theme's injected kin cells are plain anchors
too (`injectEntityKin` in `refract.js`), and it has a good excuse: it is
outside React. The owned page is inside the router, which is the whole
argument for owning the page.

**Fix.** Build, one small component already written twice in this repo.

---

### F4. The tab strip starts 15.7px left of everything else, on both pages, and the bundle's own fix is dead too

**Steps.** `/studios/464`, 1600x1000 dark, switch off and switch on.

**What happened.** Band content edge 45.5 on both. First tab at
**x = 29.8** on both. `.studio-tabs > .nav-tabs` computes
`padding: 2.8px` on all four sides. The same 29.8 at 1440, 968, 807, 600
and 390.

**Cause, measured rather than read.** `18_entity_pages.css:557` sets
`padding-left: 1.25rem` with no `!important`;
`07_scene_details.css:880` sets `body.stash-liquid-glass .nav-tabs { padding: 0.2rem !important; }`,
and 0.2rem at a 14px root is exactly 2.8px. Specificity is irrelevant
against `!important`.

**The part the builder could not see.** The bundle ships its own
corrective rule, `body.stash-liquid-glass .refract-sr-tabs .studio-tabs > .nav-tabs { padding-left: 18.5px }`,
whose comment says a "one-selector-deeper rule here does what that one
intended, with no `!important`, because this strip is inside markup only
this page renders". Simulated live by adding `refract-sr-tabs` to the
ancestor of Stash's `.studio-tabs` on the running page: **padding stays
2.8px and the first tab stays at 29.8**. The rule loses to the same
`!important` the theme's rule loses to, so the fix the page carries for
the strip it will one day draw is also dead, and it cannot be caught on
this host because the strip is never ours here. The bundle's own
`cascade.css` section names `.nav-tabs` in its prose as a selector
Bootstrap and the theme claim by name, and then does not put this rule in
the exception list.

**Rule.** 10.3, "the computed style matches the intent, not just that the
rule shipped"; 7.20 as the build log calls it.

**Fix.** Build. Scope `07_scene_details.css`'s blanket `.nav-tabs` rule
off the entity strips (it is aimed at the scene panel), or answer it in
kind in both places. Whoever fixes it should verify with a computed-style
read, not by shipping the rule.

---

### F5. A studio with no read-out tiles draws an empty plate as a 224 x 2 hairline

**Steps.** `/studios/50` (SG-Video) and `/studios/49` (Lez Poo),
1600x1000, dark.

**What happened.** `.refract-sr-grid` renders with **zero children** at
`[45.5, 153.3, 224, 2]`, with `background: rgba(20,20,24,0.74)` and a 1px
`rgba(255,255,255,0.22)` rim. On screen it is a stray horizontal rule
that stops a quarter of the way across the band, between the star row and
the Description eyebrow on 49, and between the stars and the action row
on 50.

**What should happen.** No plate. The build log's own sparse section
claims exactly this ("no read-out plate ... and zero tiles with an empty
value"), so this is the claim not holding rather than a disagreement
about design.

**Frequency.** 64 of 2,401 studios here have neither a parent nor a Stash
ID; those without an o count also have no tiles.

**Rule.** 6.22 rule 1, an empty slot carries information and a
placeholder destroys it.

**Fix.** Build, one render guard on the tile count.

---

### F6. Light mode plus the yellow accent: the active tab label is 2.89:1

**Steps.** `/studios/464`, light mode pinned through the prescript so the
mode is genuinely on, `refract.accent` pinned to yellow, 1600x1000.
Contrast from rendered pixels: modal colour of the element's parent box
as ground, the element's own computed colour composited over it.

**What happened.** `#studio-page .nav-link.active` ink `rgb(202,138,4)`
on ground `rgb(253,253,253)`: **2.89:1**. In light plus purple it is
3.89:1. Everything the owned page draws itself passes comfortably in all
three columns (lowest 6.15 dark, 6.82 light, 6.82 light+yellow; the table
is in section 3).

**Whose it is.** Stash's tab link, styled by the theme
(`07_scene_details.css`), identical with the switch off, and it is the
same strip the scene page uses. Not this lane's element, but the owned
page ships with it and 3.9 makes light plus yellow the binding case.

**Fix.** Design and build, in the theme's tab recipe, not in this bundle.

---

### F7. Three of the band's controls stay under the 44px touch floor at 390

**Steps.** `/studios/464`, 390x844, dark.

**What happened.** Of 23 visible controls in the band, 20 grow to 44px at
the narrow steps. Three do not: the network disclosure "All 21 sites" at
**54.3 x 16.8**, the Stash ID pill at **73.1 x 20**, and the five rating
stars at **17.5 x 21** each. The disclosure is the smallest target on a
phone and is the only way to see sites 13 to 21.

**Whose it is.** The stars are Stash's own `RatingSystem` and the theme's
page is the same; the disclosure and the pill are the owned page's own.

**Fix.** Build, padding on `.refract-sr-kin-more` and
`.refract-sr-sid-pill` under the narrow steps.

---

### F8. The eyebrow appears at two weights, and the surface runs to eight size/weight pairs

**Steps.** `/studios/464`, 1600 dark, every leaf node in the band.

**What happened.** Scope labels and tile labels are 10.08px / 600 with
`letter-spacing: 0.8064px` (`--track-eyebrow`, 0.08em). Network cell
names are 10.08px / **500** with `0.6048px` (`--track-label`, 0.06em).
They do the same job, one label over one value, side by side in the same
band. The full set of pairs is `28/600, 17.5/600, 12.88/400, 12.25/600,
12.25/400, 11.2/600, 10.08/600, 10.08/500` = **8**.

**Rule.** 6.13, an eyebrow is `--fs-xs`, weight 600 to 700; 3.5 rule 2,
six or seven pairs, not twenty. Collapsing 10.08/500 into 10.08/600
fixes both at once and removes a distinction nothing reads as one.

**Fix.** Design.

---

### F9. The collapse chevron: confirmed dropped, and here is what it is worth

**Steps.** `/studios/464`, 1600 dark, switch off then on. Clicked
`.detail-header .expand-collapse` on both.

**Theme's page.** The control is live: **40.5 x 33.5** at x = 464.4.
Clicking it moves `.detail-header` from `full-width` `[27, 76.8, 1546,
398.5]` to `collapsed` `[12, 76.8, 1576, 359.6]`, taking the page from
1101 to 1062: **38.9px of vertical space and a full-bleed header**. So
the build log's reading of the panel's props is right about the panel and
understates the page: the toggle does change what is rendered.

**Owned page.** The button is in the DOM (Stash's header is rendered and
hidden), invisible, and clicking it changes nothing: page height 1121 on
all three states.

**Rating.** Acceptable as a subtraction, low severity, but it should be
recorded properly rather than only in the switch's help text. The reasons:
the capability is small and one-click-restorable today; the switch copy
does name it, which is more than most subtractions get; and at the narrow
steps the owned band is already 8.1 to 29.8px SHORTER than the theme's,
so the phone loses nothing. The case against leaving it at that is that
at 1600 the owned band is 19.9px TALLER, so a user who collapses the
header today is 58.9px worse off after the switch, and DESIGN_SYSTEM
section 8 settles this subtraction for the performer page only. It
belongs in section 8 or in `HIDDEN_INVENTORY.md` as a row with the 38.9px
named, not only in a settings sub-heading.

**Fix.** Design, one paragraph in the bible; no code.

---

### F10. Minor, listed for completeness

- **The network eyebrow is a sentence.** "The network, by what each site
  holds", 36 characters at 10.08px uppercase tracked 0.08em, 245.8px
  wide, wrapping to two lines at 390. 6.13's eyebrow labels; this one
  explains.
- **The scope segments are pixel-identical only at 1600.** 154/154 at
  1600, 126/132.5 at 968, 133.3/158.8 at 390, because the two labels are
  different lengths. Two pills that are obviously a pair at the design
  width stop being one below it.
- **Nine elements in the band still carry a non-zero transition duration
  under `prefers-reduced-motion: reduce`.** The bundle's own four
  selectors are covered and measured at `transition: none`; the residue
  is Stash's `.btn` and the theme's rules for it.
- **"Stash IDs" is plural over a single pill** on every studio here that
  has one, because Stash allows several. Correct, and it reads as a
  small mismatch.

---

## 3. What passed, so the fix lane does not re-verify it

**Determinism.** Five cold loads of `/studios/464` returned identical
numbers every time: band 418.4 x 1546, one `.refract-sr` root, 12 kin
cells, 1 tile, 2 scope segments, 1,190 nodes under `#studio-page`, zero
errors. No leaked roots, no second mount, no ordering difference.

**Focus.** All 29 focusable controls in the band change on focus and all
29 get the house ring: `outline: solid 2px rgb(192,132,252)` plus, on the
larger ones, `box-shadow 0 0 0 2px rgba(168,85,247,0.15)`. Measured with
focus emulation on and a real Tab pressed first, so `:focus-visible`
matches. Nothing relies on the browser default.

**Tab order.** Favourite, organised, the three link dropdowns, the five
rating stars, then the scope segments: DOM order equals reading order,
no traps, no scroll jump. Favourite and organised carry `title`
attributes ("Add to favourites", "Mark as organised"), so the icon-only
buttons have an accessible name.

**The guarded writes.** Favourite, organised and the third rating star
each attempted exactly one `StudioUpdate`; Auto tag attempted exactly one
`MetadataAutoTag`. All four were swallowed. After all four the band was
intact and `.refract-sr-quality` still held exactly one child, so the
static-single-child contract survives a refused write. Nothing reached
the database.

**Edit.** The owned Edit forwards to Stash's button: band gone,
`refract-owned-studio` dropped, Stash's header shown, form with 19
inputs. Cancel returns the band, the scope control and all 12 kin cells.
Zero errors on both legs.

**Delete.** Opens Stash's `AlertModal`, body "Delete Brazzers?", buttons
Delete (danger) and Cancel, focus placed inside the dialog. A **real**
Escape key does not close it, but it does not close Stash's own dialog on
the theme's page either, so that is Stash's behaviour and not a finding
against this surface. Cancel closes it and leaves the band intact.

**The scope control on a content tab.** "With all 21 sites" sets
`#showSubContent`, moves the tab counts from Scenes 12 / Performers 6 to
Scenes 980 / Performers 214 and the grid from 12 to 40 cards; clicking
back restores all three. The network disclosure expands 12 cells to 21
and its label becomes "Show the top 12".

**Tabs.** On 1026 (four populated tabs) every tab renders, the URL
follows (`/scenes`, `/galleries`, `/images`, `/performers`), the band
survives each switch, one root throughout, zero errors. Zero-count tabs
are hidden by the theme's existing rule.

**Flipping the switch mid-session.** Off then a navigation: Stash's
header returns with its 2 detail items, the theme's scope reappears, the
body class drops. On again: the band returns. Both directions clean, no
errors. The disabled path renders Stash's original, which is the defect
the build log says it caught and it is genuinely fixed.

**Widths.** 1440, 968, 807, 600, 390: no horizontal overflow at any step
in either mode. The mark keeps its 280px track to 900 then becomes a
112px badge; the network drops to two tracks and six visible cells at
390 with no clipped names; the band is 8.1 to 29.8px shorter than the
theme's at 807 and below. The tab strip at 390 renders 366px wide from
x = 27 in a 390 viewport, 3px past the edge, with `scrollWidth` 386 so
the last tab is reachable by scrolling; identical on the theme's page.

**Modes.** Lite removes the blurred mark layer entirely
(`display: none`) and the band keeps an opaque floor, so nothing is left
unpinned. `prefers-reduced-transparency: reduce` turns the blur to
`filter: none; opacity: 0.12`. `prefers-reduced-motion: reduce` sets
`transition: none` on the icon buttons, scope segments, kin cells and the
quiet rating group. No `backdrop-filter` anywhere on this surface, which
is 6.5's rule for repeated controls kept.

**Hover, with a real pointer.** The quietened rating control goes from
`opacity: 0.4` to `1` on hover of `.refract-sr-quality`; kin cells take a
distinct hover fill (`rgba(20,20,24,0.74)` to `rgba(24,22,28,0.86)`).

**Contrast, from rendered pixels.** Dark / light / light+yellow. Name
16.34 / 16.15 / 16.23. Chosen scope label 6.51 / 9.82 / 9.40, chosen
scope value 14.61 / 14.56 / 14.76. Tile label 6.15 / 6.82 / 6.82, tile
value 15.56 / 15.99 / 15.99, Stash ID pill 15.56 / 15.99 / 15.99. Network
label 6.24 / 6.95 / 6.95, disclosure 7.45 / 11.36 / 10.66, cell name
6.15 / 6.82 / 6.82, cell figure 15.56 / 15.99 / 15.99. Edit 7.45 / 11.45
/ 10.74, Auto tag 16.52 / 16.49 / 16.49, Delete 7.12 / 9.30 / 9.30. Only
the tab strip fails, and it is not this bundle's (F6).

**Inventory against Stash's page.** All ten of Brazzers' `urls` are
reachable through the three icon dropdowns, verified by opening each and
collecting hrefs. Favourite, organised, rating, aliases, description
(clamped to six lines, verified on 49), parent studio as "Part of"
(verified on 756 and 171), Stash IDs as endpoint pills, o count as a tile
(verified on 347 with 55 and 1839 with 7), the children as both a ranked
grid and the tab. The sparse case suppresses the mark, the veil
(`display: none`, verified on 50, 49 and 347), the blur, the scope
control and the description, and shows zero tiles with an empty value.
The only subtraction is the collapse chevron (F9), and the only thing
drawn that should not be is the empty plate (F5).

**Coexistence.** With `webglSceneGrid`, `webglEntityGrids` and
`webglPerformerGrid` all on beside the owned studio page, the band is
unaffected and the tabs still work. Two uncaught TypeErrors appear on the
Performers and Subsidiary Studios tabs
(`createRadialGradient` / `createLinearGradient`, non-finite value).
**They are not this lane's**: reproduced identically with
`refract.ownStudioPage` off. Passed to whoever owns the grid bundles.

**Voice.** No em dashes anywhere in the deployed bundle (0 occurrences),
no emoji, sentence case throughout, British English. "Show the top 12",
"All 21 sites", "Auto tag", "Part of" all read as plain verbs and nouns.

---

## 4. What I could not exercise, and why

- **The shipping path.** `patch.instead("StudioPage")` is never called on
  v0.31.1, so the page override, its own tab strip, its own six panels,
  its own edit hand-over and the native scope that drives the lists could
  not be opened at all. Everything above is the `StudioDetailsPanel`
  mount. F2 and F4 in particular may read differently on the override,
  and F4's dead corrective rule can only be confirmed there.
- **Tags and custom fields.** Zero of 2,401 studios in this library carry
  tags, and none carries custom fields, so `.refract-sr-tag-list` and
  Stash's `CustomFields` inside the read-out plate were never rendered.
- **A favourited or organised studio.** None is favourited and one of
  2,401 is rated, and the writes are guarded, so the band was never seen
  in the favourited or organised state; 171 (rating 80) did confirm that
  a rating lifts `.refract-sr-quality` out of `is-unrated` to
  `opacity: 1`.
- **Number formatting at scale.** Stash's tab strip abbreviates
  ("Scenes 4.6K") where the band uses commas ("1,139 scenes"). No studio
  here has both children and 1,000+ own scenes, so the two formats never
  appeared side by side and I cannot say whether it reads as a clash.
- **Real touch input.** The 44px numbers are geometry; no phone was used.
- **Browser back across a document boundary.** `probe.js` reaches the
  route with `location.href`, so the first `history.back()` leaves the
  inspected target and kills the evaluation. In-app back from a network
  cell could not be reached either, because those cells are full
  navigations (F3), which is itself the measurement.
