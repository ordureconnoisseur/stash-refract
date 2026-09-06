# taggroup-fixes: the owned tag and group pages after review

The `review-tag-group` lane's two reports (`docs/briefs/owned-tag/REVIEW.md`
and `docs/briefs/owned-group/REVIEW.md`, branch `review-tag-group`, commit
3c79ac0) list fifteen findings between them. This lane fixes them in
`pages-tag/src`, `pages-group/src` and, where the markup or the rule is the
theme's, in `css/`.

## Rig

| Fact | Value |
|---|---|
| Worktree | `Projects\stash-refract-taggroupfix`, branch `taggroup-fixes` off `entity-pages` at 1faf456 |
| Instances | the two lanes' development fixtures, tag on :9994 and group on :9995, both serving `stash-fork/ui/v2.5/build` |
| Why not the real Stash | `TagPage` and `GroupPage` are not patch points on v0.31.1, so neither owned page can render there |
| Build measured | this lane's committed tree copied into each fixture's own `config/plugins/refract/`, with a line appended to that directory's `DEPLOYED_FROM.txt` per deploy |
| The fixtures' own dev plugins | `refract-tag-dev`, `refract-group-dev` and another lane's `zz-refract-kb-dev` (which loads its own copies of both bundles after the theme's) disabled for the whole sweep and re-enabled afterwards; the third had been removed by its owner by then |
| Probe | private copy of `probe.js` and `stamped.sh` on port 9253, `PROBE_LANE=taggroup-fixes`. The copy adds one thing: `PROBE_MEDIA_FEATURES`, which passes `Emulation.setEmulatedMedia` features through, so `prefers-reduced-motion` can be emulated |
| Guard | every run carried the write guard over fetch AND XHR, plus a prescript pinning `refract.ownTagPage` and `refract.ownGroupPage` to "1" through `Storage.prototype` so the boot pull cannot overwrite them |
| Contrast | sampled from the rendered screenshot: the modal colour of a three-pixel band under each element's top edge across the middle 60 per cent of its width, with the element's own computed colour composited on to it |
| Afterwards | `{ configuration { ui } }` holds no `refract` key on :9994 and a null one on :9995, which is not where it started; see the last section |

**One thing the rig taught, and it cost two wrong readings.** A contrast
sampler that takes the modal colour of an element's whole interior reads the
ink, not the fill, once the glyphs are most of the box: two scene numbers
measured 3.77 and 4.19 against a fill that is constant. Sampling the left
inset instead fails differently and worse, because on a `--radius-pill` chip
that column is outside the corner curve. The band under the top edge is the
one that is fill on a padded control, above the cap band on a text block, and
inside the curve on a pill.

## What changed, finding by finding

Every number below is measured on the fixture named, at 1600x1000 dark unless
another width or mode is given.

### Both pages

**T1 / G2. Edit handed the page over and never took it back.**
`pages-tag/src/tag/useHandBack.ts` and `pages-group/src/group/useHandBack.ts`
(the same file, one paragraph apart). The signal is Stash's own: `.detail-
header.edit` arrives when its form opens and goes when Cancel or Save closes
it, so the hook waits for the class to appear and then to go, and flips the
mode back. Nothing is on a timer: if the form never opens the page stays
handed over, because flipping it back under a user looking at Stash's row
would be a second surprise rather than a fix.

Measured, tag page: band 40 `refract-tr-*` nodes, click Edit, 0 nodes and
`.detail-header.edit` with 16 inputs, click Cancel, back to 40 nodes with the
body class restored. Group page: 53 nodes, 15 inputs, back to 53. Before this
change both stayed at 0 for the rest of the visit.

**T7 / G3. The name truncated with no tooltip.** Both names wrap to two lines
with a clamp under the wrap (6.4 still applies: a name may not set the band's
height). Measured at 390: "The Ashgrove Sequence" was one 29.4px line
truncated to "The Ashgrove Se..." in a 238px box against 303px of text, and is
now two lines at 58.8px, not truncated.

Worth recording because it nearly cost a wrapper element: `display:
-webkit-box` computes as `flow-root` when the element is a flex item, which
reads exactly like blockification. A wrapper was written, measured, and thrown
away: fed a name needing four lines, the flex item clamps to 58.8px against
207px of scroll height, identically to the wrapped version.

**T12 / G8. Five colour literals under the button tint.** Both cascade sheets.
`rgba(0, 0, 0, 0.5)` becomes `rgba(var(--scrim-rgb), 0.5)`, which 3.2 names as
the sanctioned dark film for something sitting on artwork; the accent glaze
becomes `--accent-tint` at 6.5's own 0.12 filling to 0.22 on hover, from 0.16
and 0.26. The light overrides take `rgba(var(--bg-0-rgb), A)`, which 14_light
re-points to white, instead of a hand-written near-white.

Measured: `background-color` reads `rgba(20, 20, 24, 0.5)` on every action
button on both pages, and the accent layer reads `rgba(249, 115, 22, 0.12)`.
Contrast after: tag dark Edit 7.24, Delete 8.93, Auto tag 15.92; light 8.29 /
8.61 / 15.49. Group dark 6.70 / 8.29; light 7.99 / 8.32.

**T11 / G7. Reduced motion covered four selectors and missed the rest.** One
rule per band now, and both bands answer the query the same way. Measured with
the feature emulated: the tag band's 182 elements and the group band's 116
report zero transitions between them, against a first attempt at
`.refract-tr-band *` that left the chips and both buttons transitioning
because the chip recipe's rule is (0,2,1) and a bare class selector is (0,1,0).
The page id takes it to (1,1,0), and `!important` answers 09_buttons' own
`!important` on the primary button. Scoped to the band: the tab panels below
it are Stash's components under the theme's rules.

### The tag page

**T2. "More actions" replaced the page instead of opening a menu.** It is
gone. Merge was the only action the owned row did not draw, and Stash's own
`TagMergeModal` is a registered component (upstream 714910d7, PR 7151, which
lands after the 3050d900 that makes `TagPage` patchable at all, so any Stash
that can render this page has it). The row now reads Edit / Auto tag… /
Merge... / Delete, which is Stash's own row exactly, and Merge opens Stash's
own two-step dialog in place with the band intact behind it.

Measured: the modal opens, `refract-owned-tag` stays on the body, Cancel
closes it and the band is unchanged. Nothing reached the database (the guard
counted one swallowed call, the settings sync at boot).

The hand-over survives only for a Stash whose registry has no `TagMergeModal`,
where there is genuinely nothing to open in place. It is labelled "Open
Stash's page", which is what it does, and Escape undoes it. Measured with the
component hidden from the registry: the row falls back, the door hands over
(0 nodes, Stash's row reading Edit / Auto tag… / Merge... / Delete), and
Escape restores the owned band at 40 nodes.

**T10, third bullet, and a bug behind it.** Auto tag fired the mutation
straight off the click with no confirmation, while Stash confirms it and says
why: the process cannot be undone and can match the wrong thing. The label is
"Auto tag…" again and the ellipsis is now honest, because the button opens
Stash's own three lines of warning through Stash's own `AlertModal`, printed
through `PluginApi.libraries.Intl.FormattedMessage` so they are Stash's
strings in the user's language. Measured: the dialog reads "Auto tag content
based on file paths. This will attempt to match your content against existing
metadata. This process cannot be undone and may produce incorrect matches."

**T3. The description clamped to six lines with no disclosure.** It takes the
group page's synopsis pattern whole: the same six-line clamp, the same 72ch
measure (it was 78), the same More and Less, and the same measurement fix as
ecbb955, which is that the overflow question is not asked while the text is
open, so the control cannot unmount under a keyboard user pressing Less.

Measured at 390 on tag 3: body 126px against a 210px scroll height with no
control anywhere, now More opens it to 210 and Less closes it to 126, band
703.9 to 787.9 and back, `aria-expanded` correct both ways, the control still
present while open.

**T4. Silent stand-down on a Stash without the patch point.** The group bundle
answers this by looking for a component registered from the same module as
`GroupPage`. `Tag.tsx` registers nothing but `TagPage` on any revision, so
there is no such sibling. The test used instead is the direct one: the user is
on a tag route and our override has not been called after three consecutive
seconds. It gives up after ten minutes of ticks. The line names the version
floor, as the group bundle's does.

The tag bundle's `warnOnce` also printed a trailing "undefined" on a call with
no error, which the group bundle had already fixed; the same correction is
here.

Measured on the fixture with `TagPage` refused to the bundle for the run, so
the override is registered and never called, exactly as on a released Stash:
after three seconds on `/tags/3` the console carries one line and only one,
`[refract-tag] TagPage not patchable on this Stash, so the theme's tag page is
in use. The override point arrives upstream in 3050d900 (PR 6967) and is in no
release up to v0.31.1. To look at the owned page here, set localStorage
refract.tagPageDevMount to "1" and reload.` No trailing "undefined", and the
theme's page renders underneath with zero `refract-tr-*` nodes.

**T5. A URL at an empty tab left no active tab.** `css/18_entity_pages.css`,
the zero-count hide, now carries `:not(.active)` on all three strips.
Measured on `/tags/3/galleries`: three tabs, three visible, the active
Galleries tab among them, against two visible and none active before.

**T8. Two chip vocabularies in one band.** The sub-tag and lineage chips join
the house recipe in `css/10_pills_badges.css`, on both the read-out rule and
the hover rule, and this bundle's sheet stops restating a recipe it was never
applying.

That last part is the finding inside the finding. The restatement in
`tag.css` lost to two theme rules that carry `!important` on every
declaration: `04_filters`'s detail-pill block and `08_misc_mid`'s blanket
badge fill. Both now exclude `.refract-tr *`, which is exactly what
08's own comment says to do when a badge joins a recipe. Measured before:
fill 0.08, padding 2.464px by 7.84px, line-height 15.68px, cursor auto.
After: fill 0.05, padding 0 (paid by the anchor), line-height 1, height 24px,
`--fs-sm` at 500, cursor pointer, and the recipe's own hover transition.

The pointer half needed its own answer. Stash builds a tag chip as a badge
whose single child is the link, so the recipe's 10px side band belonged to the
chip and reported `cursor: auto` while the anchor inside reported `pointer`: a
fifth of a 106px pill looked like a link and did nothing. The recipe's padding
now sits on the anchor, so the pill is the same size and all of it navigates.

One selector trap paid for twice in this pass, and it is worth stating once:
`#tag-page .refract-tr` matches nothing, because the id and the class are on
the same element. The existing ink rule in `cascade.css` shipped in that form
and was measured never applying. Every one of them is a compound now.

**T9. The sub-tag budget cut through a chip row.** The budget was 10rem
against a row pitch of 29.6px, so four rows and 22px of a fifth were drawn,
the fifth at half height under a fade. It is now
`calc(4 * 24px + 3 * var(--gap-sm))`, which is four rows exactly, and the mask
is gone: over a clean boundary it only dimmed the fourth row, and what says
there is more is the control underneath, which names the number.

Measured on tag 44 (140 children): 112.8px of budget, four rows at offsets 0,
29.6, 59.2 and 88.8, 56 chips fully visible and zero cut by the clip.

**T10, first two bullets.** "All 140 sub-tags" becomes "Show all 140
sub-tags", "all 6" becomes "Show all 6 aliases", and both pair with the fixed
"Show fewer". Verb first, quantity second, one pairing in the band.

### The group page

**G1. Every scene card's title and its scene number overlapped.**
`css/03_cards.css`, because the markup is Stash's and the chin belongs to the
card lane. Scoped to `#group-page`, which is the page id the theme's patched
group page and the owned one both keep, and which is exactly where
`fromGroupId` is set.

The cause is worth writing down, because it is invisible in either rule alone.
Minimal cards take `.card-section` out of flow and pin it to the card's
bottom, on the assumption that the card's bottom is the thumbnail's bottom.
That holds everywhere but here: the number is in flow, adds a 21px row under
the thumbnail, the card grows by 21, and the pinned chin lands on top of the
number. Card height measured 195.2 against a 174.2 thumbnail.

The answer is one row per string in both card modes. With a chin the number
takes a quiet row of its own at the chin's inset. Without one it joins the
overlay at the end of the title's line and the title gives up 6rem, which is
the number's own width plus a gap, measured against the longest string a group
in this library can make.

Measured after, on all 18 cards of group 1: card height back to 174.2, minimum
horizontal gap between the title's content edge and the number's first
character 23.9px, zero cards with the two boxes on the same line without a
gap. In classic (chin) card style, measured with `refract.minimalCards`
pinned off: the number sits on its own row, no overlap on any card.

**And a contrast problem the fix created, caught by measuring it.** In minimal
cards the number sits on the chin's gradient over the thumbnail, which is
whatever the frame happens to be. Across the fixture's eighteen cards the
ground behind it ranged from (64,64,63) to (157,153,152) on one page.
`--text-muted` read 4.38, under the floor. `--text` read 9.09 there and, being
a token that flips, 2.04 in light mode. A fixed white read 2.37 on the bright
frame. No ink survives that range on its own, so the number wears a scrim:
`rgba(var(--scrim-rgb), 0.72)`, which is 3.2's own film for something sitting
on imagery and what the duration pill already uses, with a mode-fixed white
ink written as a literal because the ground it sits on does not flip either.
Measured across every visible number: 5.69 to 14.21 dark, 6.21 to 14.21 light.

**G4. A cover with a short record left a third of the band empty.** The cover
now fits the band and only sets it when it is the taller.

The old rule read as "the band is as tall as the taller of its two items",
which sounds like the same rule and is not: the cover's height came from the
track width (260px at 2:3 is 390px, on every group), so the cover always won
and the record never set anything. The sleeve's flex basis is 0 with a floor
at the track's own width, so the cover is never taller than its column is
wide, and the taller of the two genuinely decides. The picture is still the
box: the face keeps `width: auto` against a `max-height`, so the radius and
the shadow frame the picture rather than a letterbox around it (7.19), and
they moved from the plate to the face for that reason.

Measured on group 3, the container case the review named as the shape most
groups have: band 425 to 295, sleeve 390 to 260, empty ground under the record
171.2px to 39.7px. On group 1, the full case: band 458 to 403, cover 260x390
to 224.6x337 whole and centred, no empty ground at all. No horizontal overflow
at any width, zero console errors.

The trade is stated rather than hidden: the cover is smaller than it was on
every group. The floor is what keeps a sparse record from shrinking it to a
stamp, and it is a number with a reason (the track's width) rather than taste.

**G5. The flip control wore read-out material.** It is a chip that mutates
something, so it is listed by name in `css/10_pills_badges.css` on the
read-out rule for its box and on the control rule for its material, and
`group.css` stops restating either. Measured: 62x26 at `--fill-3` with
`--text-muted` at 600, now 62x24 at `rgba(249, 115, 22, 0.12)` with an
`rgba(249, 115, 22, 0.28)` rim, `--text` ink and the recipe's 500. Contrast
15.08 dark, 13.31 light.

**G6. Ten size and weight pairs in the band.** Seven on group 1, six on group
3. Three moves, each with a reason from 3.5:

- the alias line from `--fs-lg` 17.5 to `--fs-body` 14, which is the rung the
  review named: the second-largest text in the band carrying the least
  important field, above a 21px billing value and a 14px synopsis;
- the tile values from `--fs-md` 12.88 to `--fs-body` 14, which is the type
  table's own row for a detail value and folds a rung that sat 0.63px from the
  action row's 12.25;
- the standing tail from `--fs-md` to `--fs-body`, same reason;
- and the flip control's 11.2/600 folds into the chips' 11.2/500 by joining
  the recipe.

Before, group 1: 10.08/600, 11.2/500, 11.2/600, 12.25/400, 12.25/600,
12.88/400, 14/400, 17.5/400, 21/600, 28/600. After: 10.08/600, 11.2/500,
12.25/400, 12.25/600, 14/400, 21/600, 28/600.

## What was NOT changed, and why

- **T6, six destinations disappearing on an empty tag.** The review marks it
  "Design" and asks either to match the theme's reasoning or to state the
  departure. It is a departure with a stated reason already (the routes stay
  reachable by URL) and changing it means deciding whether an owned page draws
  a rail of zero-count tabs, which is a ruling about all three owned pages
  rather than a fix. Left for the overseer.
- **The group band's own tag chips.** They still take `04_filters`'s
  detail-pill treatment rather than the house recipe. The review did not flag
  them, and the exclusion this lane added is scoped to `.refract-tr *` on
  purpose: joining the group band as well changes the ink rule for an anchor
  the group bundle does not currently style, which is a second change with its
  own measurement. Ledger row, not this pass.
- **A `--danger-tint` token.** The danger glaze takes the accent glaze's
  alphas so the row has one rhythm, but it is still two literals, because
  `01_tokens.css` belongs to the foundations lane.
- **An ink token for the artwork scrim.** 3.2 describes `--scrim-rgb` as
  having a never-flipping ink counterpart and no such token exists; the scene
  number writes the literal with the reason beside it. Same lane boundary.

## The sweep, after

Five widths plus 1600, dark and light, on `/tags/3` and `/groups/1`. Twenty
four runs, every one of them zero horizontal overflow, zero console errors,
the body class present and the band's left edge at x=27:

| Width | tag band | group band |
|---|---|---|
| 1600 | 517.4 | 403.0 (was 458.0) |
| 1440 | 517.4 | 403.0 |
| 968 | 573.0 | 550.0 |
| 807 | 633.2 | 694.2 |
| 600 | 678.8 | 1003.1 |
| 390 | 703.9 | 1158.2 |

Node counts are identical between the two modes at every width (tag 1,646 in
the page and 1,966 in the document at 1600; group 1,618 and 1,929).

The sparse cases: group 2, a name and nothing else, draws a 125px one-column
band with no empty cover track, 17 own nodes, no errors. Tag 41, one sub-tag
and nothing at either scope, draws a 172px band, 21 own nodes, no errors.

The flip still works after joining the recipe: Back to Front and back, the
image src moving front to back and back again, `aria-pressed` following, the
face 337px tall inside a band the record set, zero errors.

## Three things the fixtures said that the review could not

- **The theme's own group page renders its Scenes tab here.** The review
  records it as empty (pane height 0, no cards) and says the card-chin
  comparison could not be made against it. With the switch off on the same
  fixture it draws all 18 cards, and it takes the same fix: card height 174.2,
  the title reserving 84px, the number in its pill on the same line. So the
  collision was on both pages and both are fixed.
- **The Save exit is proven on the group page and not on the tag page.** With
  the form dirtied so Stash enables Save, the group page's form closes and the
  band returns at 53 nodes. On the tag page the mutation is swallowed by the
  guard, whose stub response is not shaped like a real one, and Stash's page
  correctly treats that as a failed save and keeps its form open, so the class
  never leaves and the hand-back correctly does not fire. The signal is the
  same class on the same `toggleEditing` call for both exits; Cancel proves it
  on both pages and Save proves it on one.
- **A preview key was on the group fixture and has been removed.** After this
  lane's runs `{ configuration { ui } }` on :9995 held
  `refract: { "refract.ownGroupPage": "1" }`. The tag fixture, measured with
  the identical guard and prescripts, held no `refract` key at all, and this
  lane's guard reported every settings write swallowed, so the likely author
  is another lane whose dev plugin was live on that fixture earlier in the
  evening. Either way it is cleared: the key now reads null and no preview
  flag survives on either fixture.
