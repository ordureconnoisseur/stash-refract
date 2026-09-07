# polish-3

The lane that acted on `docs/briefs/review3-settings/REVIEW.md` (R1 to R8),
on `docs/briefs/review3-grid/REVIEW.md` R2 (the theme's reduced-motion
answer for tiered cards), and on one item handed over mid-lane by the
overseer from `docs/briefs/review3-performer/REVIEW.md` finding 3 (the card
flip control's touch target).

Worktree `C:\Users\ethork\Projects\stash-refract-polish3`, branch `polish-3`
off `entity-pages` at `41171fc`. Probe port 9252, `PROBE_LANE=polish-3`, the
write guard on every run.

## The rig

This lane has no bundle. Its whole surface is `refract.js` and the
stylesheets, which are exactly the files the shared deploy directory holds,
and that directory belongs to the overseer. So the candidate reached the
browser through `settings-fixes-2`'s swap proxy rather than through a deploy:
pass everything through to the authproxy on `:9998`, and on the two
concatenated endpoints (`/plugin/refract/javascript`, `/plugin/refract/css`)
replace each changed file's deployed bytes with this worktree's. A match
count that is not 1 fails the request with a 500 rather than serving a bundle
that is quietly half this build. This lane's copy runs on `:9353` and
overrides six files: `refract.js`, `03_cards.css`, `11_misc_tail.css`,
`12_mobile.css`, `14_light.css`, `16_playing_card.css`.

**The deploy directory was never written to.** Every file in it was byte
identical to this tree's base with carriage returns stripped, checked before
the first run: `refract.js` md5 `39986e38fe51f04d905c45cef64572b1`, and all
nineteen stylesheets the same way. So "before" is the deployed build measured
directly (`BUILD=deployed`, straight to `:9998`) and "after" is this worktree
served in front of it. Same server, same session, same expression. Every run
prints which build it measured from the proxy's own response header, not from
a directory fingerprint.

Server state, read before the first run and again after the last: 52
`refract.*` keys, `refract.accent` still `purple`, no `own*` and no `webgl*`
key at either reading. Nothing this lane did reached the server.

### Three additions to this lane's probe copy

All three are in the private copy only; the shared `tools/measure/probe.js`
is untouched.

- **`PROBE_KEYS=" "`**: the shared key mapping turns a space into code
  `Key ` and virtual key 32 is never sent, and no button activates on that.
  A toggle button's whole keyboard contract is Space and Enter, so R7 could
  not be tested without it. Now a space maps to code `Space`, keycode 32.
- **`PROBE_KEYS="Enter"`**: `Input.dispatchKeyEvent` with `type: keyDown`
  and no `text` raises a keydown that triggers no default action, so a
  focused button never activates. That reads exactly like a control that
  ignores the key, and it cost one wrong conclusion before it was found:
  the first Enter run reported the accent unchanged and the swatch is fine.
  Enter now carries a carriage return as its text.
- **`pre-focus-swatch.js`**, a prescript that focuses one named swatch once
  the panel has rendered, so a real key has somewhere to land.

One trap worth writing down: `PROBE_KEYBOARD=1` presses Tab **after** the
prescript has focused, so a run carrying both measures the key on the NEXT
control. The first Space run focused Blue and turned the accent pink, which
is Blue's right-hand neighbour. Use one or the other.

## Commits

| hash | what |
|---|---|
| `1d1a740` | R1, R3, R5, R7 (attributes), R8: `refract.js` copy and the accent row's two ARIA attributes |
| `824f17c` | R2, R4, R6, R7 (target): the settings panel's CSS |
| `07d9b17` | review3-grid R2: reduced motion on tiered cards |
| `a101f13` | item 10: the card flip tab's 44px target |
| `a84657e` | the build log and the three ledger rows |
| `32c7472` | the cost numbers for the repeated pseudo-elements |

---

## 1. R1. "Saved per browser" is not true of the accent

**Fix.** One string. `refract.accent` is in `REFRACT_SYNC_KEYS`, so it goes
to the server's UI config with the other 51 keys and comes back on every
browser; the three keys that genuinely are per-browser are the drawer
states, which say nothing.

| | text |
|---|---|
| before | "Click a swatch to apply instantly. Saved per browser." |
| after | "Click a swatch to apply instantly. Saved with your Stash settings, so every browser you open Stash in gets the same accent." |

Read back from the accessibility tree, where it is now also the swatches'
description (R7): every one of the eight colour buttons reports it.

## 2. R2. The inert rows' reason note butts against the help

**Fix.** One declaration, plus its phone arm. The note's cell
(`.refract-setting-control-why`) now carries `padding-left: 1.5rem`, and
`12_mobile.css` nulls it below 900px where the column is the row.

Every other row gets a gutter for free: the switch cell is 100px wide with a
43px switch pinned to its right, so about 57px of empty cell separates the
help from the control. The note fills its cell, so it had none.

Measured with `Range.getClientRects()` per line box of the help against the
note's own rect, dark and light identical at every width:

| width | row | help widest line | note left | gutter before | gutter after |
|---|---|---|---|---|---|
| 1440 | Group page | 975.77 to 950.88 | 976.80 | **1.03px** | **25.92px** |
| 1440 | Tag page | 970.52 to 936.27 | 976.80 | 6.28px | **40.53px** |
| 968 | Tag page | 689.06 to 663.75 | 689.80 | **0.74px** | **26.05px** |
| 968 | Group page | 673.22 to 667.34 | 689.80 | 16.58px | **22.46px** |

The help line level with the note goes the same way: 1.03 to 25.92, and 0.73
to 29.72 on the two readings that were under a pixel.

At 600, 807 and 390 the row is stacked and the note starts on the row's own
left edge, exactly where every other control does: note left equals cell
left at all three (390: 80.59, 600: 224.59, 807: 276.34). Without the phone
arm the padding indented it 21px past every other control at 390, which the
first after-run caught.

## 3. R3. The entity-grids row closes on the band's shape

**Fix.** One sentence. The three named gaps stay.

| | tail |
|---|---|
| before | "... and the moving preview on image cards. The list changes as soon as you flip this." |
| after | "... and the moving preview on image cards. Takes effect the next time one of those lists loads." |

The four rows of "Lists drawn in one piece" now close the same way: "the next
time you open the home page", "the next time a scene list loads", "the next
time a performer list loads", "the next time one of those lists loads".

## 4. R4. The Custom logo field at 390

**Fix.** One rule in `12_mobile.css`. `11_misc_tail.css` gives the field
`min-width: 18rem !important` so a URL is readable on a desktop row; stacked,
the column IS the readable width.

| | before | after |
|---|---|---|
| row `scrollWidth` against `clientWidth` at 390 | **267 against 259** | **259 against 259** |
| input right edge | 332.6, 8.2px past the row | inside the row |
| rows overflowing their own box at 390 | **1 of 20** | **0 of 20** |
| rows overflowing at 600, 807, 968, 1440 | 0 | 0 |
| document `scrollWidth - clientWidth` | 0 | 0 |

Ten readings after (five widths, both modes): zero rows overflow anywhere.

## 5. R5. The intro no longer claims keyboard parity

| | text |
|---|---|
| before | "Editing always uses Stash's own forms, and so do the keyboard shortcuts." |
| after | "Editing always uses Stash's own forms. The rating and edit keys work on these pages too." |

The two divergences the previous clause was not telling the user about are
now a ledger row, per the ruling: on an owned page `e` means edit this
entity, so a tab list's own "edit selected" `e` is dead there; and no key
fires while a modal is open, where Stash leaves `e`, `d d` and the rating
sequence live under a Bootstrap modal. Both from
`docs/briefs/rating-keybinds/BUILD_LOG.md`; not re-measured here.

## 6. R6. Selectors that matched nothing

Removed, with the comments that described them:

| file | selector |
|---|---|
| `11_misc_tail.css` | `.refract-card-elems`, rule and comment |
| `11_misc_tail.css` | `.refract-card-elems-setting` |
| `11_misc_tail.css` | the empty `@media (max-width: 800px) { }` |
| `12_mobile.css` | `#refract-settings-section .refract-card-elems` |
| `12_mobile.css` | `.refract-card-elems` as the third of three in the margin rule |

A fifth the same sweep found: `11_misc_tail.css`
`.refract-card-preview-setting`, standing beside
`.refract-dock-config-setting` in one rule. `refract.js` mints
`.refract-card-preview` and `.refract-card-preview-real`, never the
`-setting` one; the dock row is real and keeps the rule. Grep after:
`card-elems` appears zero times in `css/`.

**The proof that the rest is live.** A CSSOM sweep of the served
stylesheets, not of the files: every selector naming this panel
(`#refract-settings-section`, `#plugin-refract-`, `.refract-setting-`,
`.refract-accent-`, `.refract-light-toggle`, `.refract-suggestion`,
`.refract-previews-box`, `.refract-preview-band`, `.refract-dock-grid`,
`.refract-logo-input`, `.refract-support`), split on commas, each part run
through `querySelectorAll` with every drawer open.

| width | mode | panel selectors | matching | not matching |
|---|---|---|---|---|
| 1440 | dark | 51 | 49 | 2 |
| 1440 | light | 51 | **50** | 1 |
| 390 | dark | 51 | 49 | 2 |
| 390 | light | 51 | **50** | 1 |

The two are state rules, not stale ones, and one of them is proved so by the
mode flip: `.refract-light-toggle.is-active` matches in light and not in
dark. The other is `.refract-dock-grid-item.is-blocked`, minted at
`refract.js:511`, with no dock item blocked on this configuration; round 3
already ruled it a state rule.

The customiser's own `.refract-cc-*` family is deliberately outside this
sweep. Those class names are composed at runtime
(`'refract-cc-hit-' + slot`), so a static check calls them dead and a live
check calls them dead whenever the chip they belong to is not open. They are
a different surface from the twenty rows and were not in R6.

## 7. R7. The accent swatches

**Attributes.** The accent row is the one row `refractSettingRow` does not
build. It now spends the help twice the way the helper does: the sub-heading
carries `id="plugin-refract-accent-help"` and each colour swatch names it in
`aria-describedby`, plus `aria-pressed` for the one that is on.

Read from Chrome's accessibility tree (`PROBE_AX_SEL=".refract-accent-swatch"`):

| | before | after |
|---|---|---|
| `aria-pressed` on any swatch | **none** | false on seven, true on the current accent |
| `aria-describedby` on any swatch | **none** | `plugin-refract-accent-help` on all eight |
| accessible description | empty | the row's help, verbatim, on all eight |
| accessible role and name | button, colour name | unchanged |
| the `.is-active` ring | present | unchanged |

**Keyboard**, real keys through `Input.dispatchKeyEvent` with the swatch
focused by prescript, guard on, four runs:

| key | focused | accent after | `aria-pressed` after |
|---|---|---|---|
| Space | Blue | `refract-blue` | Blue true |
| Space | Green | `refract-green` | Green true |
| Enter | Blue | `refract-blue` | Blue true |
| Enter | Green | `refract-green` | Green true |

Nothing reached the server on any of them: the guard swallowed the write and
`configuration.ui.refract` still reads `refract.accent = purple` and 52 keys.

**The target.** The visible disc stays 30 x 30. A centred 44 x 44
pseudo-element is the target, and the row gap goes 10px to 14px so two
neighbouring bands meet at the midpoint between two discs instead of
overlapping by 4px.

Measured by walking `elementFromPoint` outward from each disc's centre until
it stops resolving to that swatch, all nine swatches, both widths:

| width | before, x by y | after, x by y |
|---|---|---|
| 1440 | 30 x 30 | **44 to 45 by 45** |
| 968 | 30 x 30 | **44 to 45 by 45** |
| 390 | 30 x 30 | **44 to 45 by 44 to 45** |

A 5 x 5 grid of points inside the nominal 44 x 44 square resolves to the
swatch it belongs to 25 times out of 25 at 1440 and 968, and never to a
neighbour. At 390 the row wraps and three swatches lose five boundary points
to the swatch directly below: the two bands abut exactly, the centres are
44.00px apart, and the shared boundary pixel rounds to the later sibling. It
resolves to a swatch either way, never to the page behind.

The row is 350px wide before and 382px after at 1440, still inside its cell;
the accent row's `scrollWidth - clientWidth` is 0 at every width. At 390 the
wrap goes 70px to 74px tall (two lines, a 14px row gap) and does not
overflow.

## 8. R8. Two strings in plain words

The ruling named three slips in two strings; the third bullet of the
review's R8 ("Reorders glide rather than snap") was outside it and is a
ledger row.

| row | before | after |
|---|---|---|
| Lite mode | "Strip backdrop-blur + hover glow halos + card tilt (the GPU-heavy bits). Animations, shadows, and the performer carousel stay. Recommended if the home page feels janky on Chrome / Edge / Brave." | "Turn off the frosted backgrounds, the glow behind a card under the pointer, and the card tilt. Animations, shadows and the performer carousel stay. Worth trying if the home page scrolls roughly in Chrome, Edge or Brave." |
| Custom logo | "Image URL displayed in the navbar home button. Leave empty for the default Refract orb. Hosted URLs and `data:image/...` URIs are both supported." | "Image shown in the navbar home button. Leave it empty for the default Refract orb. A link to an image works, and so does an image written straight into the box as text." |

The Custom logo help was a React fragment wrapping a `code` element and is
now a plain string, so the row has one fewer node.

## 9. review3-grid R2. Reduced motion on tiered cards

Two defects, both in the theme, both measured on `/performers` with the
WebGL grid off (`pre-grid-off.js`, 0 canvases, 40 DOM cards) at 1440 under
`PROBE_MEDIA=prefers-reduced-motion:reduce`.

**One: Legendary and Perfect ignored the mode.** Their breathe-plus-float
pair is declared `!important` at
`body.stash-liquid-glass.refract-flourish-tiers :is(.performer-card, .refract-ph-card).refract-card-tier-legendary`,
specificity (0,4,1), so the JS hover-tilt's `animation: none` reset cannot
freeze a card permanently. The reduced-motion block was (0,3,1) and lost. The
block now leads with `html` and names the three card classes, (0,4,2). It
wins on specificity, not on source order and not on another `!important`; no
declaration in the tier rules was changed.

**Two: a rated card had no edge.** The whole tier halo and the white keyline
live inside the breathe keyframes, and the shared tier base paints the card's
own border transparent so the shadow stack can draw it. Stop the animation
and the card is left with nothing. Every tier now gets the resting rim every
other card has: `--glass-border` in dark, and the accent tint the light sheet
gives every `.card` in light (a matching rule in `14_light.css`, (0,5,2), or
the tier would have been the only card in a light row with a different edge).

| mode | card | animation before | after | border before | border after | rect width before | after |
|---|---|---|---|---|---|---|---|
| dark | untiered | none | none | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.12)` | 273.19 | 273.19 |
| dark | Bronze | none | none | **`rgba(0,0,0,0)`** | **`rgba(255,255,255,0.12)`** | 273.19 | 273.19 |
| dark | Silver | none | none | `rgba(0,0,0,0)` | `rgba(255,255,255,0.12)` | 273.19 | 273.19 |
| dark | Gold | none | none | `rgba(0,0,0,0)` | `rgba(255,255,255,0.12)` | 273.19 | 273.19 |
| dark | Diamond | none | none | `rgba(0,0,0,0)` | `rgba(255,255,255,0.12)` | 273.19 | 273.19 |
| dark | Legendary | **breathe and float** | **none** | `rgba(0,0,0,0)` | `rgba(255,255,255,0.12)` | **280.03** | **273.19** |
| dark | Perfect | **breathe and float** | **none** | `rgba(0,0,0,0)` | `rgba(255,255,255,0.12)` | **285.98** | **273.19** |
| light | untiered | none | none | `rgba(147,51,234,0.18)` | `rgba(147,51,234,0.18)` | 273.19 | 273.19 |
| light | every tier | as dark | none | `rgba(0,0,0,0.1)` | **`rgba(147,51,234,0.18)`** | as dark | 273.19 |

Computed `width` is 273.188px on every card, so after the fix the rendered
rect equals it: nothing is mid-float.

**Movement over 1.8 seconds**, ten samples 180ms apart, the spread of each
rect dimension:

| card | dx, dy, dw, dh before | after |
|---|---|---|
| untiered, Bronze, Silver, Gold, Diamond | 0, 0, 0, 0 | 0, 0, 0, 0 |
| Legendary | **1.21, 4.17, 2.42, 3.62** | **0, 0, 0, 0** |
| Perfect | **0.79, 3.50, 1.58, 2.37** | **0, 0, 0, 0** |

Same in light. Zero console errors on every run.

**The default mode is untouched**, measured on the same page with no media
emulation, this build against the deployed one: Perfect and Legendary keep
`refractCardBreathePerfect, refractCardFloatPerfect` and the Legendary pair,
Diamond keeps `refractCardBreathe`, every tier keeps its transparent border,
and the float drift is the same to within breathing phase (Perfect 1.16,
5.15, 2.33, 3.48 here against 1.16, 5.10, 2.30, 3.45 deployed).

**Not done, on the ruling.** The review also wanted a static halo for the
four lower tiers. The brief's ruling was the rim, and the gate it set was
"every tier's border equals the unrated card's resting rim, and no card's
rect moves over 1.8s", which is what is measured above. The canvas grids
still freeze the halo at alpha 0.86 and now disagree with the DOM in the
other direction; that is a ledger row for grid-fixes-4.

## 10. The card flip tab's target

Handed over mid-lane from `docs/briefs/review3-performer/REVIEW.md` finding
3: `.refract-card-flip-btn` measured 27.8 x 41.2 with a 29 x 42 hit band at
every width, and it is Refract's card recipe rather than the owned page's.

**Fix.** The drawn tab stays 27 x 40. Widening it would put it over the
image: it is a tab tucked into the card's right edge, and it slides out of
that edge on hover. A pseudo-element hangs off the tab's own right edge and
reaches inward, 44 x 44, centred on the tab's mid-height, which is the one
clear zone on the card. Both places the theme draws this control are covered
by the one rule: the grid card, and the performer page's own stage
(`.refract-pp-flip`, which is always visible and is where the target matters
most).

Measured the same way as the swatches, walking `elementFromPoint` out from
the tab's centre until it stops resolving to the flip button:

| surface | width | before, x by y | after, x by y |
|---|---|---|---|
| performer grid card, hovered | 1440 | **29 x 42** | **46 x 46** |
| performer grid card, hovered | 390 | **29 x 43** | **47 x 47** |
| performer page stage | 1440 | **27 x 41** | **44 x 45** |

The grid readings exceed 44 because a hovered card carries the JS tilt's
1.04 scale, which scales the band with it; the pseudo-element's own computed
box is 44px by 44px on all three.

**No neighbouring control is overlapped.** The band's rect against each
control on the same card, at both widths, on the grid:

| control | overlap |
|---|---|
| `.favorite-button` | none, vertically clear by 46.4px at 390 and 125.4px at 1440 |
| `.stash-perf-stats` | none, clear by 69.3px at 390 and 137.7px at 1440 |
| `.card-check` | none, horizontally clear by 99.0px at 390 |

**Scene cards are unaffected**, checked rather than assumed:
`/scenes?sortby=date&perPage=40` renders 40 scene cards and zero
`.refract-card-flip-btn`, so neither the tab nor its band exists there. The
control is injected for performer cards only.

**One thing observed and not changed.** On a grid card at rest the tab is
`opacity: 0` and translated fully outside the card's right edge, and it is
still hit-testable there, so an invisible target has always hung over the
gap between two cards. The band inherits that: at rest it also covers about
17px of the card's own right edge at mid-height. On a pointer that is
harmless and arguably better, because entering it hovers the card and slides
the tab out under the cursor. On touch, where there is no hover, it means a
tap in that strip flips the card instead of opening the performer. Making
the control `pointer-events: none` until the card is hovered or flipped
would close both the old and the new case in one line, but it changes the
control's reach rather than its size and was outside this hand-over.

## 11. Cost, because this build adds pseudo-elements to repeated cards

The flip tab's band is a pseudo-element on a control the home page draws 195
times, so it was measured rather than assumed. Same server, same session,
this build against the deployed one, three idle passes of thirty forced
style recalculations plus layout each:

| page | deployed, x30 | this build, x30 |
|---|---|---|
| `/` (270 cards, 195 flip tabs) | 11022.5 / 11527.2 / 10788.9 ms | 12218.1 / 10586.2 / 11140.1 ms |
| `/performers?perPage=40` | 1426.6 / 1408.0 / 1205.6 ms | 1402.0 / 1145.1 / 1107.3 ms |

The two ranges overlap on the home page and this build is the faster of the
two on the performer list. Nothing here is a signal either way.

Node counts, which pseudo-elements do not change: `/performers` is 3,582 on
both builds exactly. The home page reads 27,744 to 28,047 across three
deployed loads and 27,864 to 28,032 across three of this build, with 270
cards and 195 flip tabs on every one; the spread is the page's own, not the
change's. The only node this build removes anywhere is the `code` element in
the Custom logo help.

Zero console errors and zero horizontal document overflow on `/`,
`/performers`, `/scenes`, `/studios` and `/settings?tab=interface`.

## What was measured, and what it cost

Every number here comes from the live instance through the swap proxy, with
`pre-errs.js`, `pre-logs.js`, `pre-guard.js` and `pre-clear.js` on every run
and a seed where the surface needed one. Zero console errors on every
after-run of every surface. `node --check refract.js` and
`bash tools/lint/run.sh refract.js` exit 0; brace counts balance on all five
stylesheets touched (`03_cards` 242 and 242, `11_misc_tail` 494 and 494,
`12_mobile` 253 and 253, `14_light` 204 and 204, `16_playing_card` 241 and
241).

Two things the lane template got wrong for this lane, worth adding to it:

- `tools/` is a junction and does NOT follow a worktree, so
  `bash tools/lint/run.sh` fails with "No such file or directory" in a fresh
  tree until the junction is made. CLAUDE.md says so; the lane template does
  not, and the lint is in its own before-each-commit list.
- The shared probe cannot press Space or Enter in a way a button responds
  to. Any lane testing a control's keyboard contract needs both fixes
  described under "The rig" above, and both belong in the shared `probe.js`.
