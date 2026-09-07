# Studio page fixes: build log

The lane that answers the studio page review
(`docs/briefs/owned-studio/REVIEW.md`, reviewer branch `review-studio`,
commit 303b45f). Worktree `Projects\stash-refract-studiofix`, branch
`studio-fixes`, off `entity-pages` at 51ecea9.

## Rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 / 4de2351e |
| Theme build beside the bundle | deploy fingerprint `af8f76128f0d`, `4cfc936`, never written from this lane |
| Bundle measured | this lane's own dev plugin, `C:\Users\ethork\.stash\plugins\refract-studio-dev\` |
| Probe | private copy of `probe.js` + `stamped.sh` on port 9249, `PROBE_LANE=studio-fixes` |
| Guards on every run | `pre-guard.js` extended with `studioUpdate`, `studioDestroy`, `studioCreate`, `metadataAutoTag`, `saveFilter`, `setDefaultFilter`; `pre-errs.js`; `pre-logs.js` (level-tagged) |
| Seeds | `refract.ownStudioPage` only, set explicitly per run, `refract.studioPageDevMount` removed from localStorage in the same prescript |

**The theme's deployed copy of this bundle is loaded beside the lane's.**
`refract.yml` in the deploy dir lists `pages-studio/dist/refract-studio.js`,
so on every run there are two registrations of each patch point. The
lane's is the outer one (it registers later), so the lane's build decides
what happens and the theme's copy is only ever reached as `next`, which
with the fixes below it never is. The deploy fingerprint `stamped.sh`
prints is the THEME's, not this bundle's; the bundle hash is printed by
`deploy-dev.sh` and is quoted per phase here.

The server UI config held no `refract.ownStudioPage` and no other preview
key at the start of this lane (checked with `{ configuration { ui } }`,
the `refract` object), and the review's note about one being there no
longer applies.

---

## F1. The switch is inert on every released Stash

`3f2fdc5`

**The ruling.** The details-panel door is a legitimate component
override, not a development detour, and it becomes the shipping mount
wherever `StudioPage` is not a patch point.

**What changed.**

- `refract.studioPageDevMount` is gone: the key, `devMountEnabled()`, the
  gate in `StudioPanelHost`, and the seed line in the dev plugin. No user
  interface ever wrote it, which is what made the switch inert. It was
  not kept for development either, because it could not have shown
  anything: where `StudioPage` IS patchable our override holds the route
  and Stash never renders `StudioDetailsPanel` at all, so forcing that
  door there is a no-op.
- The panel host now stands down on one registry read,
  `stashComponent("StudioPage")`, taken at render on a studio page, which
  is the one moment the Studios chunk has loaded and the registry can be
  asked honestly. Absent means this door is the door; present means the
  override has the route and this door stays shut. That read also means a
  crash that hands the route back on a new Stash does not get a second
  attempt at the same crash through the other door.
- The page override announces its own door, so exactly one info line
  names the door on either Stash.
- The warning moved out of the panel host, where under the new rule it
  could never have fired, to a route-event watcher. The case it reports
  is the one where NEITHER name is patchable, and in that case no
  component of this bundle is ever rendered, so there is nothing to
  report it from. Stash publishes `stash:location`, so the check rides on
  that plus one immediate check for a cold load. It only calls a name
  missing once `REQUIRED_COMPONENTS` are all present, which proves the
  registry has been filled; before that "missing" is "not yet" and it
  retries, and it gives up in silence rather than reporting an absence it
  cannot stand behind (6.22 rule 2).

**Measured**, studio 464, 1600x1000, dark, the write guard on, seeds
explicit, `refract.studioPageDevMount` removed from localStorage in the
prescript so no probe profile could carry it.

Switch on (`refract.ownStudioPage = "1"`, dev key `null`):

```
body.refract-owned-studio   true
.refract-sr                 1, at [27, 76.8, 1576, 418.4]
.refract-sr-host            1
#studio-page > .detail-header   display: none
#studio-page .detail-item   0
registry                    StudioPage false, StudioDetailsPanel true
console                     info  [refract-studio] owns /studios/464
                            info  [refract-studio] mounted through StudioDetailsPanel,
                                  because StudioPage is not a patch point on this Stash
                                  (needs newer than 0.31.1, stashapp/stash #6967)
errors                      0
```

No warning. Switch off (`refract.ownStudioPage = "0"`), same run shape:

```
body.refract-owned-studio   false
.refract-sr                 0
.refract-scope              1 (the theme's), body.refract-has-scope true
#studio-page > .detail-header   display: block
#studio-page .detail-item   2   (Stash's detail rows intact)
console                     no [refract-studio] line at all
errors                      0
```

---

## F2. The scope control on the Subsidiary Studios tab

**Cause, confirmed in Stash's source rather than inferred.**
`Studio.tsx` builds `contentSwitch` once and hands it to five of the six
tabs; the `childstudios` tab gets `<StudioChildrenPanel>` and no switch.
`StudioChildrenPanel` builds its list from a `ParentStudiosCriterion`,
which extends `ILabeledIdCriterion`, not the hierarchical
`IHierarchicalLabeledIdCriterion` the content tabs' `StudiosCriterion`
extends, so **there is no depth to drive instead**: the subsidiaries list
is direct children and cannot be anything else. The reviewer's first
option is not available, so the second one is the fix.

**What changed.** Two guards, in the two places a control can fail:

1. `ScopeControl` takes `actionable` and draws nothing when it is false.
   `StudioView` resolves the active tab the way Stash resolves it (the
   URL segment, and where there is none, `defaultTab` over the same
   counts `populatedDefaultTab` uses) so the answer is right on the first
   frame rather than after Stash's `useTabKey` replaces the URL. Studios
   that land on that tab are exactly the ones where a one-frame control
   would be worst.
2. `useScope.setWide` no longer calls `setLocal` unless there was
   something to forward the click to. It used to click Stash's input if
   the element existed and then set local state either way, which is how
   the segment moved with nothing behind it (P8).

**Measured**, 1600x1000 dark, switch on, guard on.

| Page | `.refract-sr-scope` | `#showSubContent` | body `refract-sr-has-scope` |
|---|---|---|---|
| `/studios/464` (lands on scenes) | 1 | present | true |
| `/studios/464/childstudios` | 0 | absent | false |
| `/studios/458` (lands on childstudios) | 0 | absent | false |

The control's presence now matches Stash's switch exactly, which is the
test that it can act. The theme's page draws none on that tab either, so
the regression is closed rather than traded.

The working case is unchanged, re-measured on 464's Scenes tab because
the `setWide` change touches it: clicking "With all 21 sites" moves
`aria-pressed` to the second segment, `data-scope` to `all`, Stash's
switch to checked, the tab counts from Scenes 12 / Performers 6 to Scenes
980 / Performers 214 and the pane from 12 cards to 40. Clicking back
restores all five. Zero errors on both legs.

---

## F3. Network cells and "Part of" were full document reloads

`pages-studio/src/studio/RouteLink.tsx`, the component the group and
scene lanes already wrote, with one difference: the library is resolved
on first use rather than at module scope, because this bundle's
`register()` polls for `PluginApi` and so admits it can be absent when
the file is evaluated. A module-level read one tick early would pin the
anchor fallback for the session. Only a hit is cached.

**Measured** on 464 and 756, 1600x1000 dark. A marker is written to
`window` and to `sessionStorage` before the click; a document navigation
loses the `window` copy and keeps the other.

| Click | href | before | after | window marker |
|---|---|---|---|---|
| first network cell, 464 | `/studios/4` | `/studios/464/scenes` | `/studios/4/scenes` | survived |
| "Part of", 756 | `/studios/470` | `/studios/756/scenes` | `/studios/470/childstudios` | survived |

Both landed inside the router: one `.refract-sr` after,
`body.refract-owned-studio` still set, zero errors. The Stash ID pill
stays a plain anchor, correctly: it is an external link with
`target="_blank"`.

---

## F5. The empty read-out plate

`extension` is a React ELEMENT, and an element that renders null is still
truthy, so `if (!tiles.length && !extension) return null` could never
fire: the plate drew itself over zero children. The caller now passes
`null` when the slot has nothing in it, through a predicate that applies
the slot's own two conditions before the element is constructed.

**Measured**, 1600x1000 dark, switch on:

| Studio | `.refract-sr-grid` | children | box |
|---|---|---|---|
| 49 Lez Poo | 0 | - | - |
| 50 SG-Video | 0 | - | - |
| 347 OnlyFans | 1 | 1 | 45.5, 153.3, 224, 55.2 |
| 1839 lilijunex | 1 | 2 | 45.5, 236.2, 1509, 56.5 |

The hairline the review measured at `[45.5, 153.3, 224, 2]` on 50 is
gone, and the populated cases are untouched.

---

## F4. The tab strip started 15.7px left of everything else

Three files, because the fault was in three places and only the first
one was visible from any of them.

1. `css/07_scene_details.css`. The scene panel's compact-strip recipe
   claimed `padding: 0.2rem !important` on a selector list ending in a
   bare `body.stash-liquid-glass .nav-tabs`, so it took the studio, tag
   and group strips too. The padding is now its own rule and its bare
   arm excludes those three: `.nav-tabs:not(:is(.studio-tabs, .tag-tabs,
   .group-tabs) > .nav-tabs)`. The child combinator matches 18's rules
   exactly, so the set excluded here is the set claimed there. The other
   four declarations still apply to every strip.
2. `css/18_entity_pages.css`. `padding-left: 1.25rem` became
   `padding: 0.2rem 0.2rem 0.2rem calc(1.25rem + 1px)`. The value is the
   band's own inset plus its 1px rim, which is where the band's other
   rows start: measured, the strip box begins at 27 and every row in the
   band at 45.5, and both hold at 1600, 1440, 968, 807, 600 and 390, so
   this is one value and not a ladder. 1.25rem alone is 17.5px and lands
   at 44.5, a pixel short, which is the rim.
   `scroll-padding-inline: calc(1.25rem + 1px)` came with it, and it is
   the part reading the source could not predict: `12_mobile.css` turns
   these strips into a snapping scroller below 900 with
   `scroll-padding-inline: 12px`, and a snap port narrower than the
   strip's own inset drags the first tab back off the content edge.
   Measured at 390 with the padding correct and the snap padding not:
   `scrollLeft` 7, first tab 38.5. It is a resting position, not a
   transient; setting `scrollLeft` back to 0 did nothing.
   The `@media (max-width: 900px)` rule that zeroed the padding went with
   them. It was dead too, and live it would reopen the same two edges at
   600 and 390, where the content edge does not move.
3. `pages-studio/src/styles/studio.css`. The bundle's own corrective
   rule, one selector deeper, is gone. It lost to the same `!important`
   the theme's rule lost to, and it could not be caught on this host
   because the strip is never ours here. The theme's rule now serves all
   four surfaces, which is what the review asked for.

**Measured.** Verified by rewriting those exact rules in place through
CSSOM, in their own sheets and positions, with no `!important` added, so
what is measured is the cascade the files now describe rather than an
injected override. The three rewrites are asserted in every run, and so
is the new 07 selector NOT matching this strip while still matching a
scene strip.

Studio 464, `.studio-tabs > .nav-tabs`, first tab x against the band's
content edge, switch on and switch off:

| Width | before (both) | after, switch on | after, switch off | content edge |
|---|---|---|---|---|
| 1600 | 29.8 | 45.5 | 45.5 | 45.5 |
| 1440 | 29.8 | 45.5 | 45.5 | 45.5 |
| 968 | 29.8 | 45.5 | 45.5 | 45.5 |
| 807 | 29.8 | 45.5 | 45.5 | 45.5 |
| 600 | 29.8 | 45.5 | 45.5 | 45.5 |
| 390 | 29.8 | 45.5 | 45.5 | 45.5 |

Delta 0 at every step, `scrollLeft` 0 at every step, no horizontal
overflow, zero errors.

The other strips, same rewrite, 1600 dark:

| Page | strip | padding-left | first tab | content edge |
|---|---|---|---|---|
| `/tags/381` | `.tag-tabs > .nav-tabs` | 18.5px | 45.5 | 45.5 |
| `/groups/1` | `.group-tabs > .nav-tabs` | 18.5px | 45.5 | 45.5 |
| `/scenes/419` | `.scene-tabs .nav-tabs` | 2.8px | unchanged | - |
| `/performers/265` | `.performer-tabs .nav-tabs` | 2.8px | unchanged | - |

The two errors on the scene page are another plugin's
(`findScene.performers is not iterable`) and are there with the rewrite
off.

**Whose files these are.** `07` belongs to the scene panel lane and `18`
to this tree's entity-pages lane. Both were edited on the instruction in
this lane's brief, which named the two line numbers; the scene and
performer strips are measured unchanged above for exactly that reason.

---

## F6. Light mode: the chosen tab's label

The ink is `var(--accent-bright)`, from the house segmented anatomy in
`09_buttons.css` and its copy in `07_scene_details.css` for the strips
outside that list. `--accent-bright` is a fill shade, and in light it is
a fill shade on a near-white plate. `14_light.css` already defines
`--accent-ink` for exactly this and already carries the scene panel's two
disclosures for exactly this reason; the tab label is the same mistake
one surface along. One partner rule in light, dark untouched, which is
3.9 rule 4's shape.

**Measured from rendered pixels**, studio 464, 1600x1000, light pinned
through the prescript so the mode is genuinely on and the accent pinned
the same way. Ground: the modal colour inside the tab's OWN box, so the
accent tint the glyphs sit on is included rather than the plate behind
it; that is stricter than the review's parent-box ground and reads about
0.3 lower. Ink: the element's computed colour composited over it.

| Accent | before | after |
|---|---|---|
| green | 2.06 | 7.59 |
| orange (default) | 2.50 | 7.94 |
| yellow | 2.61 | 9.59 |
| teal | 2.24 | 8.21 |
| pink | 3.08 | 9.20 |
| blue | 3.25 | 9.84 |
| red | 3.27 | 9.47 |
| purple | 3.46 | 10.05 |

All eight failed the 4.5 reading floor before and none reached 3.5; all
eight clear it after, worst case green at 7.59. The label is the sole
carrier of which tab you are on, so 4.5 is its floor and not 3.

Dark, same three presets, rule present and rule absent, identical to two
decimal places: yellow 10.47, purple 6.64, green 9.47.

**Verified in the theme's own sheet.** Stash serves every plugin
stylesheet concatenated at one URL, so `14_light.css` is not addressable
as a sheet; the rule was inserted at the end of the theme's sheet, which
is after 14_light and before nothing that competes. The competitor scan
run in the same expression lists every rule in that sheet setting `color`
on a `.nav-link.active`: 07's, 09's, the settings sidebar's `.nav-pills`
and the settings container's own strip. The first two lose to this one on
specificity and order; the last two are out of this rule's scope by
selector, which is deliberate and said in the comment.

**Adjacent and NOT changed**, for the overseer rather than for this lane:
the segmented controls that share 09's active anatomy
(`.refract-list-sheet .refract-seg button.is-on`, `.refract-segmented-btn`,
`.refract-cc-seg-btn`, `.refract-cc-kind-btn`) carry the same
`--accent-bright` ink and so presumably the same light-mode failure. They
were not measured here and changing an unmeasured surface is what 10.1
forbids.

---

## The harness finding that came first: the theme's copy of this bundle wins

Worth recording before F7 and F8, because it invalidated a reading.

The theme's deploy directory carries `pages-studio/dist/refract-studio.js`
and `.css` in its own manifest, so while a lane is working both halves of
this bundle are loaded twice. Stash serves plugin assets in **descending
id order**, measured on the live page: `refract-studio-dev`, `refract`,
`performerSource`, `multiView`, `library-sorter`, `advancedRating`.

That order is right for the script and wrong for the stylesheet. The
patch that registers FIRST is the outer one, so the lane's build has to
load before the theme's or the theme's stale copy decides what happens.
But a stylesheet that loads before the theme's copy LOSES every rule the
lane has edited, at equal specificity, silently. F8 measured as not
applied when it had shipped correctly: the computed weight was 500 from
`plugin/refract/css` while `plugin/refract-studio-dev/css` carried 600 a
sheet earlier.

So the harness is two plugins now: `refract-studio-dev` for the script
and `aaa-refract-studio-dev-css` for the stylesheet, whose id sorts
before `refract` and therefore loads after it. Confirmed by the sheet
order and by the computed value flipping to 600 / 0.8064px. `deploy-dev.sh`
writes both. A first attempt named it `zz-...` on a guess that the order
was ascending by display name; it loaded first, which is how the rule was
measured rather than assumed. A separate trap on the way: a colon inside
a `description:` makes the manifest unparseable and the plugin then does
not appear in `{ plugins }` at all, with no error anywhere.

---

## F7. The touch floor at 390

Three controls under 44px tall, and three different answers, because a
hit area that overlaps a neighbouring control is worse than a small one:
the wrong thing answers.

- **The Stash ID pill** (73.1 x 20) and **the network disclosure**
  (54.3 x 16.8) are already wider than the floor and are the size they
  are on purpose. They take the floor as a hit area: a 44px
  pseudo-element, in the flow nowhere, so the visible pill and the
  visible text control do not change size. The disclosure's is centred;
  the pill's grows upward, because the read-out plate carries
  `overflow: hidden` for its rounded corners and a centred overlay
  measured 40px, clipped 4.5px below the pill. That is 10.3 exactly: the
  rule was right and the computed result was not.
- **The rating stars** are Stash's own control with 7px of clearance
  above (the icon buttons) and 7px below (the scope segments), both
  controls, so there is nothing to expand into. The row grows instead,
  21px to 44, at the narrow steps only. The glyph does not change: the
  svg is 17.5 by 14 before and after, and the button pads around it.
  The star WIDTH stays 17.5 and that is deliberate: five adjacent stars
  cannot each be 44 wide without overlapping, and an overlapping star
  sets the wrong score, which is a data-loss shape rather than a
  usability one.

**Measured**, hit heights taken by walking `elementsFromPoint` out from
each control until it stops answering, which is what a pointer actually
finds, rather than by reading the rule.

| Control | 1600 | 390 | 600 | 807 |
|---|---|---|---|---|
| Stash ID pill | 20 | 45.5 | 45 | 45.7 |
| network disclosure | 17 | 44 | 44 | 44 |
| each rating star | 21 | 44.6 | 44 | 44.8 |

The floor is a narrow-step rule (max-width 820), so 1600 is unchanged,
which is the row above saying so. The same probe asks whether either
extreme of each enlarged area is answered by something else: empty at
every width, so nothing steals a neighbour's click. Zero errors.

---

## F8. One eyebrow, not two

`.refract-sr-kin-name` was `--fs-xs` at 500 with `--track-label` beside
tile labels, scope labels and the network's own eyebrow at 600 with
`--track-eyebrow`, doing the same job in the same band. The comment above
the tile label already claimed "one eyebrow in this band, not two"; it is
true now.

**Measured**, every text leaf in the band, grouped by size and weight:

| | before | after |
|---|---|---|
| size/weight pairs | 8 | 7 |
| 10.08 / 500 | `refract-sr-kin-name` | gone |
| 10.08 / 600 | scope label, tile label, kin label | those three plus `refract-sr-kin-name` |

Seven is inside 3.5 rule 2. Identical at 1600, 600 and 390.

---

## Final pass

Studio 464 at 1600, 807 and 390, plus 458, 50 and 49, all with the write
guard on and `refract.ownStudioPage` the only key seeded and
`refract.studioPageDevMount` cleared in the same prescript.

| Page | width | switch | owned class | `.refract-sr` | host | theme scope | Stash detail items | scope control | `#showSubContent` | plate | kin cells | nodes | overflow | errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 464 | 1600 | on | yes | 1 | 1 | 0 | 0 | 1 | yes | 1 (1 tile) | 12 | 1190 | none | 0 |
| 464 | 807 | on | yes | 1 | 1 | 0 | 0 | 1 | yes | 1 | 12 | 1190 | none | 0 |
| 464 | 390 | on | yes | 1 | 1 | 0 | 0 | 1 | yes | 1 | 12 | 1190 | none | 0 |
| 464 | 1600 | off | no | 0 | 0 | 1 | 2 | 0 | yes | 0 | 0 | 1144 | none | 0 |
| 458 | 1600 | on | yes | 1 | 1 | 0 | 0 | **0** | no | 1 | 12 | 192 | none | 0 |
| 50 | 1600 | on | yes | 1 | 1 | 0 | 0 | 0 | no | **0** | 0 | 2642 | none | 0 |
| 49 | 390 | on | yes | 1 | 1 | 0 | 0 | 0 | no | **0** | 0 | 2559 | none | 0 |

1,190 nodes under `#studio-page` at 1600 is the review's own baseline
number, unchanged. Two info lines on every owned page, no warning, no
console error anywhere.

**The server's UI config.** Checked after the last run: the `refract`
object holds 53 keys and none of them is `refract.ownStudioPage`,
`refract.studioPageDevMount` or any other preview key. The review's note
about one being on the server no longer applies; nothing here put one
back, and the guard swallowed every `configureUISetting` (the counter was
1 per run and no key changed).

**The theme's deploy directory was never written.** `refract.js` still
dated 2026-09-06 19:33 and `refract.yml` 20:09, and `DEPLOYED_FROM.txt`
still ends at `4cfc936`.

## What the overseer has to do

The three theme CSS files are **committed and not deployed**, because
this lane does not write the theme's deploy directory. F4 and F6 are live
on the next full deploy of:

- `css/07_scene_details.css` (the padding split)
- `css/18_entity_pages.css` (the entity strips' inset and scroll padding,
  and the deleted max-width 900 rule)
- `css/14_light.css` (the active tab's light ink)

Both were verified by rewriting exactly those rules in place through
CSSOM with no `!important` added, so the numbers describe the cascade the
files carry; a deploy should re-read the first tab's x and the light
contrast once to close the loop.

Two things are recorded and deliberately NOT changed:

1. The segmented controls that share 09's active anatomy
   (`.refract-list-sheet .refract-seg button.is-on`,
   `.refract-segmented-btn`, `.refract-cc-seg-btn`, `.refract-cc-kind-btn`)
   carry the same `--accent-bright` ink that failed for the tab label in
   light, and presumably fail the same way. Not measured here.
2. The review's F9 (the collapse chevron) and F10 (the network eyebrow
   reading as a sentence, the scope segments only matching at 1600, the
   residual transitions under reduced motion, "Stash IDs" plural over one
   pill) were not in this lane's brief. F9 is already settled in
   DESIGN_SYSTEM section 8 for every owned page.

---

## Reconciled with entity-pages

`entity-pages` moved on while this lane ran: the shared keybinds module,
the tag and group review fixes, the settings regroup and every review
branch. Merged in here rather than left for the overseer, because the
merge touches `pages-studio/dist` and a text merge of two builds is a
file that compiles from nothing. The dist beside this note is a real
`vite build` of the merged source.

The only overlapping source file was `StudioRoute.tsx`: entity-pages
replaced its Mousetrap block with `usePageKeybinds`, this lane changed
the imports and the scope control's props, and the two do not touch. The
merge took with no conflicts and `tsc --noEmit` is clean on the result.

**Re-measured on the merged build**, all of it holding:

| Page | switch | owned | `.refract-sr` | scope | plate | kin | nodes | errors |
|---|---|---|---|---|---|---|---|---|
| 464 | on | yes | 1 | 1 | 1 (1 tile) | 12 | 1190 | 0 |
| 464 | off | no | 0 | 0 | 0 | 0 | 1144 | 0 |
| 458 | on | yes | 1 | 0 | 1 | 12 | 192 | 0 |
| 50 | on | yes | 1 | 0 | 0 | 0 | 2642 | 0 |

Two info lines and no warning on each owned page. At 390: pill hit 45.5,
disclosure 44, each star 44.6, nothing stealing a neighbour's click,
seven size and weight pairs.
