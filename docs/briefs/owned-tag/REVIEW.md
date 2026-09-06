# Owned tag page: review

Reviewed by the `review-tag-group` lane, 2026-09-07, against the 1.25.0
candidate. Nothing in this repo changed except this file; nothing was
deployed; nothing was written to any database.

## Rig

| Fact | Value |
|---|---|
| Instance | the tag lane's development fixture on :9994, a development build serving `stash-fork/ui/v2.5/build`, four seeded tags (3, 41, 43, 44) |
| Why not :9998 | `TagPage` is not a patch point on v0.31.1, so the switch cannot render the page on the user's Stash. Phase 0 of the build log is confirmed. |
| Build measured | the theme's files from `Projects\stash-refract` (entity-pages tip) copied into the fixture's own plugin dir; `{ plugins { id version } }` reads `refract 1.25.0` after `reloadPlugins` |
| The fixture's own dev plugin | `refract-tag-dev` disabled for the sweep so only the theme's bundle loaded, and re-enabled afterwards |
| Probe | private copy of `probe.js` and `stamped.sh` on port 9243, `PROBE_LANE=review-tag-group`. The copy adds one thing: a CDP bridge (`window.__cdp`, `__hover`, `__key`) so hover is a real pointer move and Enter is a real key event. |
| Guard | every run carried a write guard covering `configureUISetting`, `configurePlugin`, `tagUpdate`, `tagDestroy`, `tagCreate`, `metadataAutoTag` and the bulk forms, plus an error and console capture |
| Afterwards | `{ configuration { ui } }` on :9994 holds no `refract` key at all; on :9998 it holds no preview key |

Both the deployed build on the real server (commit 4cfc936) and the tree
tip carry the same diagnostic strings, so the stand-down finding below
holds for either. Everything else was measured on the tip.

---

## 1. Verdict

The page is well built and measurably stable: five cold loads are
byte-identical, no path produced a console error, there is no horizontal
overflow at any of the five widths in either mode, every text element
clears its contrast floor from rendered pixels, focus is visible on every
control, and the unmount leaves no nodes and no body class behind. Two
things stop it being safe to offer as a preview: Edit and More actions are
one-way doors that silently replace the whole page with the theme's
version for the rest of the visit, and the description clamps to six lines
with no way to read the rest. The last of those would embarrass the author
first, because `HIDDEN_INVENTORY.md` G4 exists precisely because the tag
page's Description had stopped appearing, and the owned page hides the
tail of it again.

---

## 2. Findings, ranked by how often a user would hit them

### T1. Edit hands the page over and never takes it back

**Steps.** `/tags/43`, 1600x1000, dark. Click Edit. Stash's edit form
appears (`.detail-header.edit`, 11 inputs, Cancel / Set image… / Clear
Image / Save). Click Cancel.

**What happened.** The body class `refract-owned-tag` is gone, the owned
band is gone, and Stash's DOM-restyled header stays. Measured still gone
4 seconds later, after clicking to another tab, and after clicking back to
the first tab. Only leaving the route and returning restores the owned
band (measured: leave to `/tags`, browser back, band returns with 40
`refract-tr-*` nodes).

**What should happen.** When edit mode ends, the page the user chose comes
back. The hand-off is a documented decision; the failure to hand back is
not in the build log at all, which records the hand-off and stops there.

**Rule.** P6 in spirit: nothing the user could do before may become
impossible. Here the surface itself disappears, and the only recovery is a
navigation nobody told them about. It is indistinguishable from a crash
that happened to fall back gracefully.

**Fix.** Build. The mode state has to reset when `.detail-header.edit`
goes away, not stay latched for the life of the mounted route.

### T2. "More actions" opens no menu, it replaces the page

**Steps.** `/tags/3`, 1600x1000, dark. Click More actions.

**What happened.** No `.dropdown-menu.show` at 0.5s, at 2.5s, or after
Escape. Instead the band unmounts, the body class drops and Stash's
restyled header takes over, showing Edit, Auto tag…, Merge... and Delete
as four buttons. The visible tab count goes from 2 to 7 at the same
moment, so the tab the user was on can move. Escape does not undo it; only
leaving the route does.

**What should happen.** A control labelled "More actions" opens a menu of
more actions. If the intent is "hand back to Stash's own row", the label
has to say that, and the change has to be reversible.

**Rule.** 6.21, a control says what it does. This one says the opposite of
what it does, and the result reads as a bug.

**Fix.** Design (the label and the affordance) and build (reversibility).

### T3. The description clamps to six lines with no disclosure

**Steps.** `/tags/3` at 390x844, dark.

**What happened.** `.refract-tr-description-body` computes
`-webkit-line-clamp: 6; overflow: hidden`, height 126 against a
scrollHeight of 210. The block's markup is a label and the `<p>`, nothing
else: no button, no link, no disclosure at any width. About 40 per cent of
the text is unreachable, and the only signal is the clamp's own ellipsis.
The same happens at any width once a description passes roughly 470
characters at the 78ch measure.

**What should happen.** DESIGN_SYSTEM 6.4, verbatim: "the composition
gives them a budget (line-clamp or max-height plus a disclosure to expand)
... Clamp with a visible affordance". The sibling group page does exactly
this: its synopsis carries a "More" / "Less" control with `aria-expanded`,
measured expanding 130.1 to 281.9 and collapsing back.

**Rule.** 6.4. Also `HIDDEN_INVENTORY.md` G4, which is the tag page's
Description going missing.

**Fix.** Build. The pattern already exists in `pages-group`.

### T4. On a Stash that cannot host it, the switch is silent

**Steps.** Real Stash v0.31.1 on :9998 with `refract.ownTagPage` seeded to
`"1"`, `/tags/376`, 1600x1000, dark.

**What happened.** The correct half: the theme's page renders, there is no
`refract-owned-tag` class and zero `refract-tr-*` nodes. The missing half:
nothing from `[refract-tag]` is logged at all. The console carries
`[refract-grid]`, `[refract-front]`, `[refract-entitygrids]` and
`[refract-scenegrid]` registration lines and nothing about the tag page.
The bundle's own diagnostics ("could not patch TagPage", "standing down:
this Stash is missing one of ...") do not fire, because the patch call
succeeds and the required components are all present; only the render
never happens.

**What should happen.** The group bundle answers the identical situation
with `watchForUnpatchableGroupPage`, which logs, once, on the same
instance in the same run: "[refract-group] GroupPage not patchable on this
Stash, so the theme's group page is in use. The override point arrives
upstream in 3050d900 (PR 6967) and is in no release up to v0.31.1."
`pages-tag/src/index.ts` has no equivalent.

**Rule.** The group lane's own statement of the problem: with the switch
on and nothing changing, "the flag is broken" and "this Stash has no such
patch point" look identical. On today's releases that is every user who
turns the switch on.

**Fix.** Build. Copy the group lane's watcher.

### T5. A URL pointing at an empty tab leaves the strip with no active tab

**Steps.** `/tags/3/galleries`, owned, 1600x1000, dark.

**What happened.** The strip renders Scenes 20, Galleries (active) and
Performers 6. The theme's rule at `css/18_entity_pages.css:105` hides any
`.nav-link` without a badge whenever the strip has at least one badge, and
the active Galleries tab has no badge, so it computes `display: none`.
Result: two tabs, neither marked active, over a Galleries pane. Measured
`anyActiveVisible: false`. On the theme's page the same URL keeps all
seven and the active one visible, because none of its tabs carries a badge
so the rule never fires.

**What should happen.** The build log says "The open tab is the exception:
a URL pointing at an empty tab still shows that tab." The component
renders it; the theme's stylesheet then hides it. This is 10.3's "the
computed style matches the intent, not just that the rule shipped".

**Rule.** 10.3. Reachable by bookmark, by a shared link, and by browser
history.

**Fix.** Build. Either the rule takes `:not(.active)`, or the page draws a
zero badge on the open tab.

### T6. On a tag with nothing anywhere, six destinations disappear

**Steps.** `/tags/41` (one sub-tag, nothing at either scope), owned and
theme, 1600x1000, dark.

**What happened.** Owned: one tab, "Scenes". Theme: seven tabs, all
visible. The theme's own rule comment gives the reason it keeps them: with
nothing badged, "the whole strip stays and the page still shows its
destinations rather than an empty rail". The owned page renders no
zero-count tab at all, so that case has no rail.

**What should happen.** Match the theme's reasoning, or state the
departure. The tabs remain reachable by URL (`/tags/41/images` renders and
shows its own tab), so this is a route lost from the interface rather than
a capability lost.

**Fix.** Design.

### T7. The name truncates with no way to read it

**Steps.** `/tags/3` at 390x844, dark, and `/groups/1` for comparison.

**What happened.** `.refract-tr-name` computes `white-space: nowrap;
overflow: hidden; text-overflow: ellipsis` and carries no `title`
attribute, on the span or on its `h2` parent. The fixture's tag names are
short enough to survive; the sibling group page, which uses the identical
recipe, renders "The Ashgrove Sequence" as "The Ashgrove Se…" in a 238px
box against 303px of text with no tooltip. Stash's own `h2` on the same
page at the same width computes `white-space: normal`, wraps to two lines
(77.6px) and never truncates.

**What should happen.** The name is the one field that identifies the
entity. Section 8 states the principle for the performer card: a card must
always be identifiable.

**Fix.** Design or build: wrap, or carry a `title`.

### T8. Two chip vocabularies in one band, and the row that navigates is the quieter one

**Steps.** `/tags/3`, 1600x1000, dark, alias row against sub-tag row.

**What happened.** Aliases use the theme's canonical `.refract-chip`:
fill `--fill-3` (0.05), padding `0 10px`, `line-height: 1`, and the shared
sheet's hover, which brightens the rim to `--glass-border-bright` and the
fill to `--fill-4`. Sub-tags and lineage use Stash's `.tag-item` restated
in this bundle: fill 0.08, padding 2.464px 7.84px, line-height 15.68px,
no hover response measured with a real pointer (`matches(":hover")` true,
background, border and transform all unchanged) and `cursor: auto` on a
link. The two rows sit 40px apart and are the same 24px pill at the same
size and weight, so nothing distinguishes them except which one answers
the mouse, and it is the wrong one.

**What should happen.** 6.7: a pill that mutates something must look
different from a pill that reports something. Here the readout responds
and the link does not. `10_pills_badges.css` also says in terms: "do not
restate the recipe in your own file ... A chip that needs to differ states
WHY at its own selector". The build log flags joining the list as an
overseer decision; the resting-state numbers are not the same numbers, so
the two will drift.

**Fix.** Design decision, then build: join the list, and give the link row
the hover.

### T9. The sub-tag budget cuts through a chip row

**Steps.** `/tags/44` (140 children) at 1600, and `/tags/3` at 390.

**What happened.** The run is clipped to 140px against a 320px scroll
height, which lands mid-row: the fifth row of chips is drawn at half
height under a fade, above the "All 140 sub-tags" control. The build log
describes a four-row budget; what renders is four and a half.

**Fix.** Design. Clip on a row boundary.

### T10. Voice

- The reveal pair is "All 140 sub-tags" to expand and "Show fewer" to
  collapse: a quantity, then a verb. 6.21 asks for the plain verb.
- At 390 the alias reveal reads "all 6", lower case, naming nothing.
- Stash labels its dialog-opening actions "Auto tag…" and "Merge..."; the
  owned row drops the ellipsis from Auto tag while still opening a modal,
  so the signal that a dialog follows is gone.

**Fix.** Design.

### T11. `prefers-reduced-motion` covers four selectors and misses the action row

**Measured.** With the media feature emulated, `.refract-tr-edit` keeps
`transition: background 0.18s, box-shadow 0.18s, color 0.18s`; so do Auto
tag, More actions, Delete and the reveal control. The bundle's rule lists
only `.refract-tr-icon-btn`, `.refract-tr-scope-seg`,
`.refract-tr .refract-chip` and `.refract-tr .tag-item`. The build log
says the condition "drops the chip and button transitions".

These are colour transitions, which 3.7 rule 3 explicitly permits under
reduced motion, so the defect is the inconsistency inside one band and the
claim in the log, not the motion itself. Low.

### T12. Family drift, not this page's alone

The four action buttons paint `background-color: rgba(0, 0, 0, 0.5)`
(0.62 on hover for the secondaries) underneath the accent or danger tint
gradient. 6.5's recipe is `--accent-tint` over the page, and 3.2's
sanctioned dark film for something sitting on artwork is `--scrim-rgb`,
not a literal. The theme's own tag page uses the recipe exactly
(`rgba(249,115,22,0.12)` filling to 0.2 on hover). The performer bundle
carries the same five literals, so this is a decision the owned-pages
family made together rather than a defect of this lane; it belongs in the
drift ledger. Low.

---

## 3. What passed, so the fix lane need not re-verify it

- **Determinism.** Five cold loads of `/tags/3` at 1600 dark returned
  identical numbers every time: band 517.4, 1,646 nodes under the page,
  1,966 in the document, the same two tabs, zero errors, zero overflow.
- **Widths and modes.** 1440, 968, 807, 600 and 390, dark and light: no
  horizontal overflow anywhere, band x and width identical to the theme's
  at every step, and the action buttons grow from 28px to 44px below 900
  so the touch floor is met where it matters.
- **Contrast from rendered pixels**, ground sampled from the screenshot
  beside each element and the element's own computed colour composited on
  to it. Eleven elements: dark 5.63 to 15.98, light 6.72 to 15.97. Every
  one clear of its floor, in both modes.
- **Focus and keyboard.** Every band control takes a visible accent
  outline at 2px with the house ring where it carries one. Enter activates
  the scope segments and the reveal (verified with real `keyDown` events
  carrying text; `rawKeyDown` alone does not activate a button, which cost
  this review one wrong reading). ArrowLeft and ArrowRight move the tab
  strip and the URL follows.
- **The scope control.** Both segments work by mouse and by keyboard, the
  counts follow whichever tab is open (scenes on Scenes, performers on
  Performers), the tab counters re-read, the URL is preserved, and it is
  not drawn at all where there is nothing to choose between.
- **The reveal.** "All 140 sub-tags" to "Show fewer" and back, list 140 to
  319.9 and back, band 342.2 to 522.1 and back, `aria-expanded` correct
  throughout.
- **The Delete dialog.** Stash's `AlertModal` on the 6.14 recipe
  (`rgba(11,11,11,0.94)`, 16px radius), title "Delete Redhead (scene)?",
  Cancel closes it, the band survives. Escape does not close it, and does
  not on the theme's page either, so that is Stash's.
- **Writes.** Every control was exercised with the guard installed and
  every attempt was refused and named: Favourite attempted `tagUpdate`,
  Auto tag opened Stash's own modal, Delete attempted nothing until
  confirmed. Nothing reached either database.
- **The switch.** Flipped off and on again mid-session with a real
  re-navigation: the band unmounts leaving zero `refract-tr-*` nodes and
  no body class, and returns clean. Browser back after leaving the route
  restores it identically.
- **Two switches at once.** With the WebGL scene grid on as well, the
  canvas draws inside the owned page's Scenes tab, no errors, no overflow.
- **Vocabulary.** Backdrop-filter expressions on the page are 6px, 10px
  and 14px only, all ladder rungs. Every font size in the band comes from
  the scale.

---

## 4. What could not be exercised, and why

- **Images, Galleries, Groups, Markers and Studios tabs with content.**
  The fixture's four tags carry only scenes and performers, and this
  review writes nothing to the database, so five of the seven panels were
  only ever seen empty.
- **A description long enough to clip at a desktop width.** The fixture's
  longest runs five lines at 1600. The clamp defect was measured at 390
  instead, where the same text overflows the six-line budget.
- **The band over real artwork.** The fixture's tag image is a flat
  swatch, so the `prefers-reduced-transparency` treatment (blur removed,
  the raw image left at 0.2 opacity under the veil) could not be judged
  for legibility over a detailed frame. On a busy still it puts sharp
  high-frequency detail under band text, which is worth an eyeball on a
  real library before release.
- **The eight accents.** Measured in the default orange only. Every
  accent-carrying value read back as a `var(--accent-rgb)` derivation, so
  there is no evidence of a hard-coded hue, but that is an argument rather
  than a measurement.
- **The switch on a Stash that can host it, on the real library.** No
  released Stash has the `TagPage` override point, which is the build
  log's own open item 1.
