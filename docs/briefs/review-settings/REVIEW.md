# review-settings

A review of two things on the deployed 1.25.0 candidate, by a lane that
built neither: the Refract settings section as a user meets it after this
update, and the theme's own regression fixes with every preview switch
off.

Rig: own copy of `probe.js` / `stamped.sh` on port 9244,
`PROBE_LANE=review-settings`, every run carrying the write guard, the
error capture, and a prescript that PINS all nine preview keys to `"0"`
(a plain `setItem` is not enough here: the server copy is pulled over
localStorage at boot and this box's copy carries one preview key, see
S10). Build measured throughout: `af8f76128f0d`, the deploy directory at
`C:\Users\ethork\.stash\plugins\refract\`, Stash `v0.31.1`. Nothing in the
repo was changed except this file; nothing was deployed; no mutation
reached the server (every `configureUISetting` in every run was swallowed
and counted: 11 in the toggle battery, 3 in the navigation run).

---

## 1. Verdict

The nine switches WORK. Every one writes its key, flips its own state,
attempts the server sync, and takes effect on the next navigation with no
reload; twenty cold loads across four scene cells reported zero uncaught
errors and zero theme `console.error` calls. What would embarrass the
author is not the machinery, it is the shelf they are on: all nine sit
inside a drawer headed "The Suggestion Box", introduced by "Things I'd
never pick myself. But you asked, so here they are. Enable at your own
aesthetic risk", split down the middle by four unrelated switches, and
labelled with the words the build used for them (WebGL, canvas, DOM
nodes, "Owned") rather than the words a user has. Two of the nine cannot
do anything on any Stash that exists, and say so in the last sentence of
a 400-character paragraph rather than at the switch.

Eight of the nine regression fixes hold to the lane's own figures, the
tag fold identical across five cold loads in all four cells and the O
counter back as Stash's own control; one does not. The performer's
details text is no longer hidden but it renders as a single ellipsised
line, 3,710 characters into 502 pixels on performer 257, because the
follow-up commit that extended the fix to studios and tags dropped an id
from the selector and lost the cascade to the read-out grid's own rule.

Safe to offer the previews to users once the shelf is rebuilt: nothing
here loses data and every switch falls back to the version the user
already has. The details regression should be fixed before 1.25.0 ships,
because it is the bug the rollback was called for and it is on by
default.

---

## 2. The settings section

### What is actually there

Twenty `.setting` rows in `#refract-settings-section`, measured at
1600x1000 dark on a cold load. Four sit at the top level; sixteen are
inside a second `<details class="refract-suggestion-box">` that is
**closed on a cold load** (`hasAttribute("open")` false).

| # | in | row | control | checked | sub-heading |
|---|---|---|---|---|---|
| 0 | top | Accent colour | buttons | - | 53 ch |
| 1 | top | Lite mode | switch | false | 193 |
| 2 | top | Card customiser | drawer | - | (its own `<details>`, open) |
| 3 | top | Mobile dock | grid | - | 191 |
| 4 | box | Studio banner | switch | false | 90 |
| 5 | box | **WebGL performer grid (preview)** | switch | false | 263 |
| 6 | box | **WebGL studio, tag, group, gallery and image grids (preview)** | switch | false | 342 |
| 7 | box | **WebGL scene grid (preview)** | switch | false | 333 |
| 8 | box | Group by enabled state | switch | true | 193 |
| 9 | box | Hide player center controls | switch | false | 189 |
| 10 | box | Active-filter chips | switch | false | 198 |
| 11 | box | Scene metadata | switch | **true** | 181 |
| 12 | box | **Owned performer page (preview)** | switch | false | 342 |
| 13 | box | **Owned scene page (preview)** | switch | false | 407 |
| 14 | box | **Owned tag page (preview)** | switch | false | 422 |
| 15 | box | **Owned group page (preview)** | switch | false | 568 |
| 16 | box | **Owned home page (preview)** | switch | false | 396 |
| 17 | box | **Owned studio page (preview)** | switch | false | 364 |
| 18 | box | View-mode minimiser | switch | true | 120 |
| 19 | box | Custom logo | text | - | 143 |

The nine new ones are in bold. Together they carry 3,437 characters of
help text.

### S1. The nine previews are shelved under a taste disclaimer

**Steps.** `/settings?tab=interface`, any width, either mode. Scroll to
Refract, open "The Suggestion Box".

**What happens.** The drawer's summary reads:

> **The Suggestion Box**
> Things I'd never pick myself. But you asked, so here they are. Enable at
> your own aesthetic risk.

That is the only framing sentence any of the nine previews gets. It is
correct for Studio banner and Custom logo, which is what the drawer was
built for. It is wrong for nine engineering previews, and it is the first
thing a user reads about them: it says the author would not choose them
and that the risk is a matter of taste.

**What should happen.** A preview drawer of its own, with one sentence
that says what a preview is and carries the three guarantees all nine
share, so the nine paragraphs stop repeating them. Proposal in section 3.

**Rule.** 6.21, "a control says what it does"; and 6.22.3, an
introduction is an invitation, in the interface's voice.

**Fix.** Design (structure and copy). Build only for the extra `<details>`.

### S2. Two of the nine cannot do anything on any Stash that exists

**Steps.** Same, then read the last sentence of each row.

- Owned tag page: "Needs a Stash with a tag page override point, **which
  no release has yet**; on anything older the restyled page is used."
- Owned group page: "Needs a Stash newer than 0.31.1: the group page only
  became overridable after that release, and **until then this switch
  does nothing**."

This box runs `v0.31.1` (`{ version { version } }`), which is current.

**Measured.** Both still behave like live controls. Clicking the label
flips the checkbox in the same tick, writes the key (`refract.ownTagPage`
and `refract.ownGroupPage`, both `null` to `"1"`), and fires a
`configureUISetting` that the guard swallowed. Nothing on screen ever
changes, on any page, on any release the user can install.

**What should happen.** A control that cannot act is disabled with the
reason beside it, or carries the reason at the switch rather than at the
end of a 422 and a 568 character paragraph. The 568-character one is the
longest piece of copy in the panel and its operative clause is last.

**Rule.** 6.21 (a control says what it does), 6.22.2 (absent is permanent
and says so).

**Fix.** Design and build.

### S3. The nine are split down the middle by four unrelated switches

Rows 5-7 are the three canvas previews. Rows 12-17 are the six page
previews. Between them sit Group by enabled state (a Settings > Plugins
sort), Hide player center controls, Active-filter chips, and Scene
metadata. A user scrolling the drawer meets three previews, four ordinary
settings, then six more previews, with nothing saying the first three and
the last six are the same idea.

Within the six, the order is performer, scene, tag, group, home, studio:
not alphabetical, not by how often a user opens that page, and not
grouped by whether the switch can do anything yet (the two dead ones,
tag and group, are third and fourth).

**Fix.** Design.

### S4. Every label names the implementation

6.21: "Labels name what the user controls, in their vocabulary, not the
implementation's: 'Lite mode', never 'disable backdrop-filter'."

The nine labels and their help texts use: WebGL (3 labels), canvas (4
texts), "thousands of DOM nodes" (2 texts), "Refract's own component" (5
texts), "override point" (1), and "Owned" (6 labels). "Owned" is this
project's internal word for a surface Refract draws rather than restyles;
it appears in six user-facing labels and is defined nowhere in the
interface.

**Fix.** Design (copy). Proposal in section 3.

### S5. "Owned home page" is not a page rebuild, and its own copy says so

Its sub-heading: "Draw each home-page row's cards **on one canvas**
instead of a card each. Same rows, same headings, same see-all links..."
That is the canvas family, not the page-rebuild family. Its label puts it
in the middle of the five real page rebuilds, so a user who reads the six
"Owned ... page" rows as one set is wrong about one of them, and wrong in
the direction that matters: the other five stop two of Stash's own
settings applying, and this one does not.

**Fix.** Design (rename and regroup).

### S6. Six of the nine do not say when the change lands. It lands on navigation.

The three canvas rows each end "Takes effect the next time a ... renders."
None of the six page rows says anything. `refract.js` knows the answer and
says it in a comment beside each toggle ("the owned page reads this key on
every render from its own bundle, so the change takes effect on the next
navigation").

**Measured**, one session, no reload, 1600x1000 dark:

| step | `.refract-pr` | `.refract-ph` | `.detail-header` |
|---|---|---|---|
| switch off, on `/settings` | - | - | - |
| switch ON, then pushState to `/performers/6` | **true** | false | false |
| back to `/settings`, switch reads `true` | - | - | - |
| switch OFF, then pushState to `/performers/6` | false | **true** | true |

Zero uncaught errors across the whole walk; the settings section rebuilt
itself on the return leg (`#refract-settings-section` present, the row
found again). So the behaviour is right and the copy is silent about it.

**Fix.** Design (copy).

### S7. "Hide player center controls" is American in a British-English panel

The same panel says "Accent colour" and "Card customiser". 6.21's first
bullet is explicit. Should be "Hide the player's centre controls".

While there: "Group by enabled state" does not say what is grouped. Its
sub-heading has to carry the noun ("On the Settings > Plugins page..."),
which the label should be doing.

**Fix.** Design (copy).

### S8. Every switch does toggle its key, and the write is attempted and swallowed

**Steps.** Open the drawer, click each label, wait 1.5s, read the key,
the checkbox and the swallow counter, then click back.

| key | checkbox flipped | key written | server sync attempted |
|---|---|---|---|
| `refract.webglPerformerGrid` | yes | null to "1" | yes, swallowed |
| `refract.webglEntityGrids` | yes | null to "1" | yes, swallowed |
| `refract.webglSceneGrid` | yes | null to "1" | yes, swallowed |
| `refract.hideSceneMeta` | yes | null to "1" | yes, swallowed |
| `refract.ownPerformerPage` | yes | null to "1" | yes, swallowed |
| `refract.ownScenePage` | yes | null to "1" | yes, swallowed |
| `refract.ownTagPage` | yes | null to "1" | yes, swallowed |
| `refract.ownGroupPage` | yes | null to "1" | yes, swallowed |
| `refract.ownFrontPage` | yes | null to "1" | yes, swallowed |
| `refract.ownStudioPage` | yes | "1" to "0" | yes, swallowed |

Ten for ten, eleven swallowed mutations, zero errors, and every checkbox
returned to its starting state on the second click. This one passes
outright.

Note the last row: `refract.ownStudioPage` was already `"1"` when the run
started, which is S10.

### S9. The section fits a phone, and the switch is a 43 x 26 target

**Measured at 390x844, drawer open, dark:** `documentElement.scrollWidth
- clientWidth` = **0**, and every row reports `scrollWidth - clientWidth`
= 0. Nothing overflows.

Two things worth recording anyway:

- Rows inside the drawer are **258.8px** wide against **312.8px** for the
  rows outside it: the drawer costs 54px of the 390, or 17 per cent of
  the screen, to say "these are inside a box".
- With the drawer open the Refract section runs from y=729 to y=7016,
  **6,287px** of scrolling for twenty rows on an 844px screen. The nine
  previews alone occupy 2,466px of that.

The switch's real hit target, found by hit-testing every pixel of the
control cell against the label (the `::before` is what receives the
click; the input is `position:absolute; z-index:-1; opacity:0` and never
hit), is **43 x 26** at 390. The review checklist's 44px touch floor is
missed on the short axis by 18px. This is Bootstrap's `custom-switch` as
Stash ships it and every Stash setting has the same target, so it is not
new in 1.25 and not this release's to fix; it belongs in the drift ledger
rather than in a lane's backlog.

### S10. The server's UI config carries one preview key

`{ configuration { ui } }` on `localhost:9999` holds 52 `refract.*` keys,
one of which is a preview key:

```
refract.ownStudioPage = "1"
```

It did not come from this lane: every run carried the write guard, and
every `configureUISetting` was swallowed and counted rather than sent. It
is left in place. Other review lanes are measuring the same server right
now and it may be one of their seeds or the user's own choice, and
deleting another session's state mid-run is exactly the failure the
worktree rule exists to prevent. Flagging it for the overseer instead:
if 1.25.0 ships with a preview already enabled on this box, the box is
not a clean first-run.

### What the section does right

- The section is at the top of the Interface tab and rebuilds itself
  after a navigation away and back.
- The drawer is closed on a cold load, so a user who does not want any of
  this never sees the nine rows.
- Scene metadata is honoured by the owned scene panel too: `refract-scene.js`
  reads `refract.hideSceneMeta`. The two switches do not fight, and the
  regression fix survives the preview being on.
- Every one of the nine falls back rather than failing, and every help
  text says so.
- Zero errors on every settings run at every width and in both modes.

### On duplication

The Scene metadata switch is **not** a duplicate of anything: no other
control in the panel touches the metadata strip, and the owned scene panel
reads the same key. The problem is its position. It is the only switch in
the drawer whose default is ON, its copy says "On by default, the way
Stash draws it", and it sits directly above the six page previews, where
it reads as a tenth preview. It is a restore-Stash's-default switch and
belongs beside Lite mode at the top level, not in a drawer of opt-in
extras.

---

## 3. A regrouping, with copy

The current drawer reads as sixteen unrelated switches, nine of which are
one direction. Four changes.

### A. Two drawers, not one

Leave "The Suggestion Box" as it is, for the taste-level opt-ins it was
built for. Add a sibling drawer after it:

> **Previews**
> Parts of Refract being rebuilt. Each one is off until you turn it on,
> each falls back to what you have now when it meets something it cannot
> draw, and none of them changes anything in your library. Editing always
> uses Stash's own forms.

Three sentences that nine paragraphs currently repeat between them.

### B. Two labelled bands inside it

Eyebrows in the house treatment (6.13), so nine rows read as two ideas:

- **Pages Refract draws itself**
- **Lists drawn in one piece**

### C. Rename every row so the label says what the user gets

Drop "(preview)" from all nine: the drawer says it once, and the suffix
is what pushes the longest label to 55 characters.

| now | proposed | band |
|---|---|---|
| Owned scene page (preview) | Scene page | pages |
| Owned performer page (preview) | Performer page | pages |
| Owned studio page (preview) | Studio page | pages |
| Owned tag page (preview) | Tag page | pages |
| Owned group page (preview) | Group page | pages |
| Owned home page (preview) | Home page rows | lists |
| WebGL scene grid (preview) | Scene list | lists |
| WebGL performer grid (preview) | Performer list | lists |
| WebGL studio, tag, group, gallery and image grids (preview) | Studio, tag, group, gallery and image lists | lists |

Order within each band is what a user opens most, first, with the two
that cannot work yet last and marked.

### D. Copy, one row at a time

Each is one sentence of what changes, one of what does not work yet, one
of when it lands. The shared caveats have moved to the drawer.

**Pages Refract draws itself**

- **Scene page** - "Refract draws the panel beside the player instead of
  restyling Stash's: the tags fold to what fits, the performers collapse
  to a row of faces, and the player itself is untouched. On Stash 0.31,
  Merge opens Stash's own panel first. Takes effect the next time you
  open a scene."
- **Performer page** - "Refract draws the performer page instead of
  restyling Stash's. Stash's own details collapse and blurred background
  image stop applying here. Takes effect the next time you open a
  performer."
- **Studio page** - "Refract draws the studio page instead of restyling
  Stash's, and the two scene counts come from the page's own data instead
  of a second request. Stash's own details collapse and blurred
  background image stop applying here. Takes effect the next time you
  open a studio."
- **Tag page** - "Refract draws the tag page instead of restyling
  Stash's: parent tags move above the name and the two counts follow
  whichever tab is open. **No Stash release supports this yet**, so the
  switch has nothing to change until one does."
- **Group page** - "Refract draws the group page instead of restyling
  Stash's: the covers become one sleeve you can turn over and the running
  time, release date and scene count are stated once at the top. Stash's
  own details collapse, its compact variant and the blurred background
  image stop applying here. **Needs a Stash newer than 0.31.1**, so on
  every release out today the switch has nothing to change."

Both dead rows should also be `disabled` with the reason as their
`title`, so the switch cannot be flipped into a state that does nothing.

**Lists drawn in one piece**

- **Home page rows** - "Draw each row of the home page in one piece
  instead of a card at a time, so a long row scrolls smoothly. Scene and
  performer rows only; every other row stays exactly as it is. Needs
  Stash 0.28 or newer and a working WebGL context. Takes effect the next
  time you open the home page."
- **Scene list** - "Draw the scene list in one piece instead of a card at
  a time, with one hover preview at a time instead of a video per visible
  card. Same toolbar, same filters. Falls back to the list you have now
  on the Classic scene card and in light mode. Takes effect the next time
  a scene list loads."
- **Performer list** - "Draw the performer list in one piece instead of a
  card at a time. Same cards, same toolbar, same filters. Falls back to
  the list you have now on a card look it cannot draw yet. Takes effect
  the next time a performer list loads."
- **Studio, tag, group, gallery and image lists** - "Draw those five
  lists in one piece instead of a card at a time. The count row under
  each card is drawn but is not clickable yet. Takes effect the next time
  one of those lists loads."

### E. Two rows leave the drawer, one label is fixed

- **Scene metadata** moves up beside Lite mode. It is on by default and
  it restores what Stash shows; it is not an opt-in extra, and it should
  not be sitting at the head of the preview run.
- **Hide player center controls** becomes **Hide the player's centre
  controls**.
- **Group by enabled state** becomes **Group plugins by enabled state**.

### What the drawer looks like afterwards

```
Refract
  Accent colour
  Lite mode
  Scene metadata
  Card customiser            (drawer, open)
  Mobile dock
  The Suggestion Box         (drawer, closed)
      Studio banner
      Active-filter chips
      View-mode minimiser
      Hide the player's centre controls
      Group plugins by enabled state
      Custom logo
  Previews                   (drawer, closed)
      PAGES REFRACT DRAWS ITSELF
      Scene page
      Performer page
      Studio page
      Tag page               (disabled, no release supports it)
      Group page             (disabled, needs newer than 0.31.1)
      LISTS DRAWN IN ONE PIECE
      Home page rows
      Scene list
      Performer list
      Studio, tag, group, gallery and image lists
  (donations footer)
```


---

## 4. The theme's own regression fixes, previews off

Every run in this section pinned all nine preview keys to `"0"`. Where the
regressions lane recorded a number, its number is quoted beside mine.

### R1. FINDING: the performer's details text is present, and clipped to one line

This is the one thing in this review a user will hit, and it is half of
the regression the lane was created to fix.

**Steps.** `/performers/257`, 1440x1000, dark, previews off. Read the
Details row at the foot of the record.

**Measured** on `.detail-item.details .detail-item-value`:

| | performer 257 | performer 6 | 257 at 390 | studio 49 (correct) |
|---|---|---|---|---|
| characters in the DOM | 3,710 | 690 | 3,710 | 82 |
| `white-space` | **nowrap** | **nowrap** | **nowrap** | pre-wrap |
| `font-size` | **12.88px** | **12.88px** | **12.88px** | 14px |
| `overflow` / `text-overflow` | **hidden / ellipsis** | hidden / ellipsis | hidden / ellipsis | visible / clip |
| lines | **1** | **1** | **1** | 2 |
| `clientWidth` | 502 | 502 | 277 | 546 |
| `scrollWidth` | **22,280** | **4,099** | **22,280** | 546 |
| share of the text on screen | **2.3%** | 12.2% | **1.2%** | 100% |

The lane's build log records 546px, 14px and 51 lines for 257, and 546px,
14px, 10 lines for 6. Neither reproduces on the shipped candidate.

**Why.** Both rules match the element; the wrong one wins. Read live out
of the document by matching every rule against the element, not by reading
the source:

| rule | specificity | wins |
|---|---|---|
| `.detail-item-value` (Stash's own) | (0,1,0) | no |
| `body.stash-liquid-glass #performer-page .refract-ph .detail-group .detail-item-value` : `white-space: nowrap !important; font-size: var(--fs-md) !important` | **(1,4,1)** | **yes** |
| `body.stash-liquid-glass .detail-header .detail-item.details .detail-item-value` : `white-space: pre-wrap !important; font-size: var(--fs-body) !important; max-width: 62ch` | (0,5,1) | no |

An id beats any number of classes, so the read-out grid's own rule wins
and a biography is rendered as one ellipsised read-out. Only `max-width:
62ch` survives, because the grid rule does not declare one, which is why
the value reports `max-width: 502.294px` while the text inside it is a
single line.

**How it got here**, from the history rather than from reading:

- `7f0f13c` wrote the value rule as `#performer-page .refract-ph
  .detail-group .detail-item.details .detail-item-value`, specificity
  (1,5,1). That beats the grid rule, and it is what the lane measured.
  Its numbers were right when it took them.
- `7fbb420` ("The description measure is capped on the studio and tag
  pages too") replaced that selector with the `.detail-header` form so it
  would reach studios and tags as well. It reached them: studio 49 now
  measures 546px, 14px, pre-wrap, two lines, no overflow, and tag 2519's
  description the same. But dropping `#performer-page` dropped the
  specificity from (1,5,1) to (0,5,1), and the performer page went back to
  one clipped line with nothing failing anywhere.

**What should happen.** The biography wraps at 62ch in `--fs-body`, on the
performer page as well as on studios and tags.

**Rule.** 10.3: "The computed style matches the intent, not just that the
rule shipped. A correct rule that lost the cascade is indistinguishable
from no rule." And 6.6, because this field is the only place the
biography appears.

**Fix.** Build, one line: put the performer-scoped selector back beside
the `.detail-header` one, or raise the `.detail-header` rule above the
grid's `#performer-page` rule. Then assert `scrollWidth` against
`clientWidth` on 257, which is the number that would have caught it.

### R2. The scene toolbar's O counter: PASS

`/scenes/103836` and `/scenes/17783`, 1440x900 and 390x844, dark and
light.

| | 1440 dark | 390 dark | 1440 light |
|---|---|---|---|
| `.count-button` in the toolbar | 2 | 2 | 2 |
| Play Count pill | 67.84 x 26 (103836), 59.39 x 26 (17783, value 2) | 74.66 x 26 | 67.84 x 26 |
| O Count pill | 70.91 x 26 (103836), 61.91 x 26 (17783, value 3) | 78.16 x 26 | 70.91 x 26 |
| toolbar scrollWidth / clientWidth | 356 / 356 | 384 / 384 | 356 / 356 |
| overflows | no | no | no |
| buttons per counter | 2, `tabIndex` 0, none disabled | same | same |
| Refract proxy in front of them | none | none | none |
| glyph mask present | yes | yes | yes |
| focus ring rule | `2px solid var(--accent-bright)` at offset 2 | | |

59.39 and 61.91 on 17783 are the lane's own figures to the hundredth.
Nothing was clicked on a real scene: presence, geometry, focusability and
ownership are asserted from the DOM.

### R3. The scene tag fold: PASS, identical on five cold loads in every cell

Twenty cold loads, five per cell, previews off, dark. Every cell reported
the same value five times out of five.

| scene | width | lead chips | fold | invisible chips | pane overflow | lead row top | performer row |
|---|---|---|---|---|---|---|---|
| 103836 (24 tags) | 1440 | 20 x5 | +4 more | 0 | 0 | 506.2 | y=357.8 |
| 32880 (138 tags) | 1440 | 26 x5 | +112 more | 0 | 0 | 375.5 | y=357.8 |
| 103836 | 390 | 24 x5 | no fold | 0 | 0 | 631.3 | y=483.0 |
| 32880 | 390 | 138 x5 | no fold | 0 | 0 | 484.5 | y=466.8 |

Every figure matches the lane's final table (20 / +4, 26 / +112, 24, 138,
and 357.8 / 482.9 / 466.8 for the performer row). Zero leaked "Read more"
buttons on every load, zero invisible lead chips, zero errors.

### R4. The performer page card follows the customiser: PASS

Slot list seeded with `pre-pills.js`, which pins `refract.pcPills` against
the server pull and swallows every mutation. Grid card on `/performers`,
page card on `/performers/6`, same seed, 1440x1000.

| seed | grid card | page card |
|---|---|---|
| `rating,age,o,scenes` | rating, age, o count, scenes | rating, age, o count, scenes |
| `age` | age | age |
| (empty) | strip present, no pills | strip `display: none`, width 0 |

Same slots in the same order on both surfaces in all three seeds, which is
exactly what the regression was. One asymmetry, worth a line rather than a
finding: on an empty slot list the page card hides its strip (which the
lane's log says it should) and the grid card leaves a 255.8px empty flex
box in place. Zero errors.

### R5. The details text on a studio and a tag: PASS

| page | field | value width | font | white-space | lines | overflow |
|---|---|---|---|---|---|---|
| studio 49 | details | 546.0 | 14px | pre-wrap | 2 | none |
| tag 2519 | description | 546 | 14px | pre-wrap | 1 | none |

Both take `--fs-body` and the 62ch cap, and both wrap. This half of
`7fbb420` did what it set out to do; see R1 for the half it cost.

### R6. The filter sidebar and its toggle on /scenes: PASS

1600x1000 dark, previews off, three states in one session:

| state | hide class | toggle x | sidebar x | pane margin-left | first card x | toolbar x | doc overflow |
|---|---|---|---|---|---|---|---|
| default | true | -3 | -250 | 0px | 17.0 | 463.1 | no |
| opened | false | 247 | 0 | 235px | **259.0** | 584.1 | no |
| closed again | true | -3 | -250 | 0px | **17.0** | 463.1 | no |

259 open and 17 closed at 1600 are the lane's own numbers. The toggle is
39.5 x 33.5 at opacity 1 in all three states, and closing returns every
value to its starting figure.

At 390 Stash overlays rather than shifting, as the lane recorded: first
card 20.4 closed and 27.4 open, `margin-left` 0px either way, no document
overflow either way.

### R7. The scene metadata strip and its switch: PASS

`/scenes/103836`, 1440x900, dark.

| | switch on (default) | switch off |
|---|---|---|
| `body.refract-hide-scene-meta` | false | true |
| strip `display` | flex | none |
| strip height | 46.3 | 0 |
| rows / links | 4 / 1 (the Director link) | 4 / 1, not painted |
| lead chips | 20 | **24** |
| fold | +4 more | none |
| lead row top | 506.2 | **443.7** |
| performer row | y=357.8 | **y=295.4** |

46px on a four-row scene is the lane's figure, and switching the strip off
gives the room back to the fold, which re-measures and lands on the
pre-metadata numbers the lane recorded (444 and 295.4). The two features
are wired to each other rather than each holding a fixed size. At 390 the
strip measures 46.3 on 103836 and 30.2 on 32880, both keeping the Director
link. The owned scene panel reads the same key (`refract.hideSceneMeta`
appears in `pages-scene/dist/refract-scene.js`), so the switch survives
its own preview being on.

### R8. The phone list sheet: PASS

`/scenes` at 390x844, dark, opened by tapping the sort control, which is
the gesture a person makes.

Groups: Sort by, Saved filters, View, Actions. Rows:

```
Random                                        action=sort-field
Direction        [Ascending, Descending*]
Saved filters                                 action=saved
Per page         [20, 40*, 60, 120]
Cards per row    [Two cards per row*, One card per row]
Display mode     [Grid*, List, Wall, Tagger]
Reshuffle                                     action=reshuffle
Play through this list                        action=play
New scene                                     action=new
Select, export, edit, delete                  action=ops
```

Display mode is there with the active mode marked, Reshuffle is there,
Play through this list is there. Clicking List put a table on screen
(`.table-list, table` present afterwards), which is the thing a phone could
not do before. No row overflows. The probe's read-back of Stash's own
button group came back empty because it uses `:has(> .btn-primary)` and
this Stash marks the active mode with `.active`; that is the dead selector
the lane documented, and the table on screen is the substantive proof.

### R9. The light-mode contrast fixes: PASS, in both modes

Method is the light-contrast lane's own: the declared ink composited over
a ground read out of the rendered PNG, because these chips are painted
with gradients and `getComputedStyle().backgroundColor` reads transparent.
1600x1000, purple preset, eight cards sampled per page.

| element | mode | lane's after | measured now |
|---|---|---|---|
| studio card caption link | light | 14.94 | **14.23 to 15.01**, ink `rgb(38,38,38)` |
| studio card child link | light | 14.94 | **14.30 to 15.01** |
| studio card caption link | dark | 12.21 | **11.99 to 12.81**, ink `rgb(221,221,221)` |
| tag card count link | light | 11.26 to 11.36 | **10.80 to 11.36**, ink `rgb(81,28,129)` (`--accent-ink`) |
| tag card count link | dark | 6.38 to 6.45 | **6.26 to 6.59**, ink `rgb(192,132,252)` |
| count value, unrated scene | light | 13.54 | **13.67**, ink `rgba(0,0,0,0.88)` |
| count value | dark | 9.52 | **9.45**, ink `rgba(255,255,255,0.92)` |
| tier chip label, unrated | light | 4.66 | **4.63**, ink `rgba(0,0,0,0.56)` |
| tier chip label, rated | light | 5.60 | **8.97** (a different scene's tier ground) |
| tier chip value, rated | light | - | **10.17** |

The spread inside each row is the card ground moving from card to card,
not the ink moving: the ink is one value per row and it is the value the
light lane shipped. No light-mode element measured under 4.5.

**Re-stated, not re-flagged**: the unrated tier chip label measures
**3.39:1 in DARK** (ink `rgba(255,255,255,0.42)` on `rgb(65,55,75)`),
against the light lane's 3.38. That lane measured it, declined to change
it because its brief was light-only, and wrote it up as a real shortfall
belonging to whoever owns `07_scene_details.css`. It is still open and it
is still under 4.5.

---

## 5. Ranked findings

Ranked by how often a user would meet them.

1. **R1, the performer biography renders as one clipped line.** Every
   performer with a biography, every width, both modes, previews off,
   which is the default. 3,710 characters reduced to 502px of one line on
   performer 257; `scrollWidth` 22,280 against `clientWidth` 502. A
   specificity loss introduced by `7fbb420` after the lane measured. Fix
   is build, one selector.
2. **S1, the nine previews are shelved under "Things I'd never pick
   myself ... enable at your own aesthetic risk".** Everyone who opens the
   drawer. Fix is design.
3. **S3 and S5, the nine are split by four unrelated switches and one of
   them is filed with the wrong family.** Everyone who opens the drawer.
   Fix is design.
4. **S4 and S6, labels name the build and six of nine never say when the
   change lands.** Everyone who reads a row. Fix is design (copy).
5. **S2, two of the nine cannot act on any Stash that exists** and still
   flip, write a key and sync. Anyone who tries the tag or group page
   preview, which is two rows in six. Fix is design and build.
6. **S11, no switch in the panel shows keyboard focus, and none has an
   accessible name.** Every keyboard and screen-reader user, on all
   sixteen switches, not only the nine. Not new in 1.25. Fix is build.
7. **S7, "Hide player center controls" is American, "Group by enabled
   state" does not name what it groups.** Fix is design (copy).
8. **S10, the server's UI config already holds `refract.ownStudioPage =
   "1"`.** Affects whoever ships from this box. Fix is housekeeping.
9. **S9, the switch's touch target is 43 x 26 at 390.** Inherited from
   Bootstrap and shared with every Stash setting. Drift ledger, not a
   lane's backlog.

### S11, in full: focus and names on the switch recipe

**Steps.** `/settings?tab=interface`, 1600x1000 dark, drawer open,
`PROBE_KEYBOARD=1` so Chrome has seen a real key press. Focus each of the
nine switches and read the rendered pixels.

**Measured.** Every switch is reachable (`tabIndex` 0, not disabled) and
`:focus-visible` matches. The accent ring is declared, and it is declared
on the wrong element:

| | value |
|---|---|
| `input.custom-control-input` on focus | `outline: rgb(192,132,252) solid 2px` |
| that input's own box | `position: absolute`, `opacity: 0`, `z-index: -1`, 14 x 17.5 |
| `label.custom-control-label` on focus | `outline: ... none 3px` (style `none`), `box-shadow: none` |
| the label's `::before`, blurred vs focused | byte-identical, three bevel shadows, no ring |
| accent-coloured pixels in a 190 x 74 region around the focused switch | **0 of 14,060** |

So the ring is painted on an invisible element behind the page at a
position 47px away from the visible switch, and nothing reaches the
screen. Calibration on the same page: the accent swatch button and the
Custom logo input both take a visible `outline: rgb(192,132,252) solid
2px` on focus, so the house ring works elsewhere in this panel.

Second half: the checkbox has no accessible name. `aria-label` null,
`aria-labelledby` null, and the `<label for>` is the empty switch track,
so `accessibleName` is `""`. The `<h3>` that names the setting is in a
sibling `<div>` and is not associated with the input. A screen reader
announces sixteen unlabelled checkboxes.

**Rule.** 10.3 ("focus is visible on every interactive element, using the
house ring, not the browser default and not nothing. Count the controls
and count the rings") and 6.6.

**Fix.** Build. The ring belongs on `.custom-control-input:focus-visible ~
.custom-control-label::before`, and each input wants an `aria-labelledby`
pointing at its `<h3>`. Not new in 1.25: the recipe is shared with every
switch in the panel, so this is one fix for sixteen controls.

---

## 6. What passed, so the fix lane does not re-verify it

- All ten switches write their key, flip in the same tick, attempt the
  server sync and restore on a second click. Eleven swallowed mutations,
  zero reached the server.
- Toggling a page preview mid-session and navigating without a reload
  swaps the page in both directions, and the settings section rebuilds
  itself on the way back.
- The section renders at 1600 and 390, in dark, light and lite mode, with
  `documentElement.scrollWidth - clientWidth` = 0 and no row overflowing
  in any of them. Twenty rows in every configuration, zero errors.
- The Suggestion Box is closed on a cold load, so a user who wants none of
  this never sees the nine rows.
- Scene metadata and the owned scene panel read the same key and do not
  fight.
- R2 through R9 above: the O counter, the tag fold on twenty cold loads,
  the performer page pills on three seeds, the studio and tag details
  text, the filter sidebar in three states at two widths, the metadata
  strip with its switch both ways, the phone sheet's four demoted
  controls, and ten contrast rows in both modes.
- Zero uncaught errors and zero theme `console.error` calls on every run
  in this review, across roughly sixty page loads.

---

## 7. What I could not exercise, and why

- **Real hover.** The probe dispatches synthetic clicks, which do not set
  `:hover`. The suggestion summary's hover wash (`background: var(--fill-1)`)
  and its chevron's hover opacity (0.35 to 0.65) were read from the rules
  and not exercised; so was the switch's hover state.
- **The eight accent presets and the seven light presets.** The contrast
  numbers above are the purple preset only. The light lane resolved
  `--accent-ink` across all eight and recorded 8.22 to 11.26 on the card
  ground; I did not repeat that sweep, so the tag count link's floor is
  taken from their table rather than re-measured.
- **`prefers-reduced-motion` and `prefers-reduced-transparency`.** Not
  exercised on the settings section.
- **Clicking a real O counter or play counter.** Nothing was clicked on a
  real scene, by the same rule the regressions lane worked under. The
  counters' ownership is asserted from the DOM: they are Stash's own
  buttons with no proxy in front of them.
- **The two dead previews' actual surfaces.** Tag and group previews were
  toggled and their keys verified, but there is no Stash on which their
  page could render, so nothing about those two surfaces was measured.
- **`refract.ownStudioPage = "1"` on the server** was left in place rather
  than removed, because other review lanes are measuring the same server
  and deleting another session's state mid-run is the failure the worktree
  rule exists to prevent. Flagged in S10 instead.
- **One hung probe attempt** early in the run produced no output for two
  minutes and was killed by PID; every number in this report comes from a
  run that reported cleanly, on build `af8f76128f0d`.
