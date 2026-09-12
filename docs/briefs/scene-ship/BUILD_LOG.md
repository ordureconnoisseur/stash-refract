# Owned scene panel: the ship lane

The three findings in `docs/briefs/review5-scene/REVIEW.md` (lane
`review5-scene`), fixed and measured. Worktree
`Projects\stash-refract-sceneship`, branch `scene-ship`, off `entity-pages`
at `d8c85ee`.

Everything is in `pages-scene/src` with `pages-scene/dist` rebuilt and
committed beside it, plus two rows in `docs/briefs/owned-pages/LEDGER.md`.
`refract.js` is not touched, and neither is any file in `css/`;
`pages-scene/dist/refract-scene.css` is byte-identical to the tree and to
the deployed copy (`f609bab866da`) at every commit, so the lane has no
stylesheet and the whole-tail rule in the lane template does not arise.

| Commit | What |
|---|---|
| `cbcb52d` | N1, a press that is not a menu item dismisses the theme's overlay |
| `3c9715c` | N2, tag chip counts take the locale's digit grouping |
| `8ca1a6b` | N3, the record row's labels come from Stash's own strings |

## Environment

| Fact | Value |
|---|---|
| Stash | v0.31.1, through the auth proxy on :9998, the real database |
| Deployed build measured against | `FULL TREE e95e56f entity-pages (overseer, v1.25.0 candidate, inventory complete, defaults on)`; every file this surface loads compared with `\r` stripped and identical to the tree before every run: `refract.js` `1dfcb951511c`, `css/07_scene_details.css` `8f784bda30a5`, `css/12_mobile.css` `b6e29423b18f`, `css/14_light.css` `65677f67bbd9`, `css/15_lite.css` `507d70ea2c42`, `pages-scene/dist/refract-scene.css` `f609bab866da` |
| Probe port | 9254, `PROBE_LANE=scene-ship`, private copies of `probe.js`, `stamped.sh` and `entity/` with 9223 changed to 9254 and nothing else; `probe.js` byte-identical to `tools/measure/probe.js` apart from the port |
| Write guard | the shared `pre-guard.js` on every run; it already covers `sceneMerge`, `scenesDestroy` and `SceneUpdate`, so this lane needed no widening |
| Flag seeding | `pre-clear.js` on every run, which removes every `own*Page` and `webgl*` key before the page's first script; the switch defaults ON, so the owned panel needs no seed and the theme's panel is seeded with `pre-ownScenePage-off.js` |
| Dev plugin | `refract-zzzzzzz-sship-dev`, JS only, id sorting after `refract` so it loads FIRST and this lane's `ScenePage` override is the outer one; `pre-onepatch.js` drops any LATER registration and **every run in this log reports `patchDropped: 1`** |
| Bundle fingerprints | `dist/refract-scene.js` `4f96c36d6641` before, `4b8480888a7f` at N1, `c0312df1c0a5` at N2, `fcfcef6a49e5` at N3 and final; `dist/refract-scene.css` `f609bab866da` throughout |
| Scenes | 103836 (24 tags, 2 performers, a description), 32880 (138 tags), 17783, 17189, 2149, 10050, 63572, 146005 |

Other lanes had dev plugins installed throughout (`refract-zz-perfinv-dev`,
`refract-zzz-fship-dev`, `refract-zzzz-egship-dev`,
`refract-zzzzz-gridship-dev`, `refract-zzzzzz-sgship-dev`, plus the CSS dev
plugins `aa-egship-css-dev` and `aa-perfinv-css-dev`). Neither CSS dev plugin
ships a sheet this surface loads (one is `refract-entitygrids.css`, the other
`refract-pages.css`), and the before and after runs of every comparison below
were taken in the same session with the same set installed.

The theme's own deploy directory was never written.

---

## The rig fault that cost two runs, and the guard added for it

Worth first, because a reader of the numbers below needs to know how they
were checked.

`probe.js` puts no timeout on its CDP calls, so a run that hangs never
exits. The next run's Chrome then cannot bind 9254, `/json/list` answers
from the FIRST browser, and **both runs drive one document**. Nothing
fails: the stamp is written into whatever document answered, the mode and
the route agree, and `stamped.sh` reports numbers. What arrives is two
action scripts interleaved in one window, every snapshot pushed twice, and
in the run that exposed it a tab click from the PREVIOUS tab's script
(`.nav-link[data-rb-event-key='scene-video-filter-panel']` inside the
History run, with every reading duplicated and the active tab reading
Details where the script had clicked History).

Two guards, both in this lane's scratch:

1. `mine-clear.ps1` runs before every probe and kills only this lane's
   leftovers: node processes whose command line names `sship/probe.js`,
   the `timeout` wrappers around them, and Chromes on port 9254, which is
   this lane's own port. It fails the run if the port is still held.
2. `summarise.py` prints `CONTAMINATED` when a snapshot tag repeats in one
   run, which is the signature of two drivers in one document. Every table
   below comes from a run that printed no such line.

The template's own warning about this is about OTHER lanes holding the
port. The expensive case is your own previous run, because its script looks
like yours.

---

## N1. Two taps on the kebab alternate on every tab at 390

### The reproduction, with real taps

103836 at 390 x 844, dark, no key seeded (the switch defaults on). Per tab:
one real click on the tab, then **six** real clicks on `#operation-menu`,
each resolved at the element's own centre in the page so the browser's hit
testing decides what was pressed, with a snapshot after each.

Before, the overlay count after each of the six taps:

| at 390, owned panel, before | tap 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Details | 1 | 0 | 1 | 0 | 1 | 0 |
| **Markers** | **1** | **1** | **1** | **1** | **1** | **1** |
| Filters | 1 | 0 | 1 | 0 | 1 | 0 |
| File Info | 1 | 0 | 1 | 0 | 1 | 0 |
| **History** | **1** | **1** | **1** | **1** | **1** | **1** |

On Markers and History the painted item count stayed at 7 from tap 2 to tap
6 while `.dropdown-menu.show` read 0 and `#operation-menu` read
`aria-expanded="false"`: the review's reading, reproduced byte for byte.

### The mechanism, measured rather than reasoned

The snapshot carries the card's box, the kebab's centre and what
`document.elementFromPoint` returns at that centre:

| at 390, owned | card box | kebab centre | hit at the kebab's centre |
|---|---|---|---|
| Details | `35, 647.7, 320, 285.8` | `354.8, 401.1` | `DIV.st-op-menu-overlay` |
| **Markers** | `35, 305.3, 320, 285.8` | `354.8, 401.1` | **`DIV.st-op-menu-card`** |
| Filters | `35, 545, 320, 285.8` | `354.8, 401.1` | `DIV.st-op-menu-overlay` |
| File Info | `35, 440.9, 320, 285.8` | `354.8, 401.1` | `DIV.st-op-menu-overlay` |
| **History** | `35, 306.2, 320, 285.8` | `354.8, 401.1` | **`DIV.st-op-menu-card`** |

So the difference between a tab that works and a tab that sticks is whether
the centred card is drawn over the kebab. `refract.js` dismisses its scrim
only when the press lands on the scrim itself
(`if (e.target === overlay)` in `buildOperationMenuOverlay`), the card's
face claims the press and dismisses nothing, the body delegate needs
`closest("#operation-menu")` and the target is the card, and the kebab's
`onBlur` closes THIS component 150ms later. Painted menu, closed
component, and no gesture left that clears it, because every further tap
lands on the same card.

The review measured `DIV.st-op-menu-overlay` at that point and this lane
measures `DIV.st-op-menu-card`; the card's right edge is x 355.0 and the
kebab's centre x 354.8, so the two readings are the same pixel either side
of a boundary. Both say the press is not on the scrim.

**Why not the geometric fix.** "Inset the kebab" moves it LEFT, further
onto the card, which is the worse of the two states: the card's face
dismisses nothing at all. To clear the card the kebab would have to move
RIGHT, past x 355, into the 35px scrim band the card's `max-width: 320px`
leaves at 390; on a panel narrower than 360 that band is 20px wide, so the
kebab's centre would have to sit within 20px of the panel's right edge with
a 44px touch target. That ties the strip's layout to a card width in
`07_scene_details.css` and moves the strip's measured geometry at one
width. The overlay covers the kebab at every width where the two meet, so
the second tap can only ever land on the theme's chrome: the press has to
be answered, not avoided.

### What was built

One effect in `OperationsMenu` (`pages-scene/src/scene/ControlStrip.tsx`):
a **capture-phase** `click` listener on `document` that closes the theme's
overlay and this component together, unless the press is on an item (an
operation, the theme's own handler's) or on the kebab (the theme's trigger,
which its delegate already dismisses). It acts only while
`body.refract-owned-scene` is present and only when an overlay exists, so
it is inert on Stash's own panel and during a hand-over.

Bound for the life of the strip rather than while the menu is open: the
blur fires on the mousedown, so on a tap held longer than 150ms the
component is already closed by the time the click arrives, and a listener
bound to `open` would have been removed half way through the gesture that
needs it.

The overlay selector and its removal moved into
`pages-scene/src/scene/themeChrome.ts`, which the standby stage's sweep
already needed; `OWNED_BODY_CLASS` moved from `SceneRoute.tsx` to
`types.ts` so the strip can read it without an import cycle.

This is the bundle's side of the ruling's two options. The one-line change
in `refract.js` (`e.target === overlay` to "the press is not on an item")
would close the same fault on every surface the theme paints that overlay
into, and it is left to the overseer with a ledger row, for two reasons:
this lane may not write the theme's deploy directory, so a `refract.js`
change could not be measured here at all; and the panel already owns the
other half of this overlay's lifecycle through the sweep.

### The proof, three pairs of taps per tab

After, at 390 x 844, dark, six real taps per tab on the final build
(`refract-scene.js` `fcfcef6a49e5`), `patchDropped: 1` on every run:

| at 390, owned panel, after | tap 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Details | 1 | 0 | 1 | 0 | 1 | 0 |
| **Markers** | **1** | **0** | **1** | **0** | **1** | **0** |
| Filters | 1 | 0 | 1 | 0 | 1 | 0 |
| File Info | 1 | 0 | 1 | 0 | 1 | 0 |
| **History** | **1** | **0** | **1** | **0** | **1** | **0** |

`aria-expanded` reads true, false, true, false, true, false on all five
tabs; the painted item count reads 7, 0, 7, 0, 7, 0; `.dropdown-menu.show`
reads 1, 0, 1, 0, 1, 0. The kebab's centre still hit-tests to
`DIV.st-op-menu-card` on Markers and History, which is the press the panel
now answers.

### Against the theme's panel, the switch seeded "0"

The same six taps per tab with `refract.ownScenePage` seeded `"0"`, before
and after this lane's build, in the same session:

| at 390, theme's panel | tap 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Details, before / after | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 |
| Markers, before / after | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 |
| Filters, before / after | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 |
| File Info, before / after | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 |
| History, before / after | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 |

The theme's kebab sits at `367, 353.1` and its card's right edge at x 355,
so every tap there lands on the scrim and the theme's own handler answers
it. Unchanged by this lane, as it must be: the bundle stands down with the
switch off.

### What still works through the overlay

| after the fix, at 390 | reading |
|---|---|
| a real tap on `.st-op-menu-item` nth 1 ("Generate...") | overlay 0, items 0, `aria` false, and Stash's Generate dialog is up: "Generating for 1 Scene. Scene covers Previews Animated..." |
| a real Escape with the menu open, 1600 | overlay 0, items 0, `.dropdown-menu.show` 0, `aria` false (the scene-fixes-4 N3 fix still holds) |
| Merge, then Cancel, at 1600 and 390 | the panel comes back whole; see the hand-back table below |

---

## N2. The chip counts take the locale's digit grouping

### Before and after, 103836 at 1600, dark

| 103836 at 1600 | owned, before | owned, after (N2 alone) | theme's panel |
|---|---|---|---|
| chips in the lead row | 21 | **21** | n/a (the theme's chips are Stash's) |
| leaf strings of four or more bare digits | **17** | **1** | 0 |
| leaf strings grouped with commas | **0** | **17** | 20 |
| the first six counts | `411 766 815 835 1307 1343` | `411 766 815 835 1,307 1,343` | `1,307 1,343 1,603 1,871 1,936 2,004` |

The one bare four-digit string left in the panel is the studio code
`100751`, which is an identifier rather than a count and is bare on the
theme's panel too (it reads there as part of `Studio Code: 100751`).

Measured with the N2 commit deployed alone (`c0312df1c0a5`), so the count
is the review's own 21 and not the 19 the finished build shows; N3's longer
labels take two chips out of the lead row, which is recorded under N3.

### What was built

`formatCount` in `pages-scene/src/scene/format.ts`, one `Intl.NumberFormat`
built once and reused, with `String(n)` as the fallback where `Intl` is
absent or throws, called from the one site that prints a count
(`TagRow.tsx`). It is the same choice `formatDateTime` in
`DetailsPanel.tsx` already makes for the record row's dates, so the panel
now follows the reader's locale for both its numbers and its dates. Stash's
own `Counter` goes through react-intl's `formatNumber`, which follows the
locale Stash is configured in rather than the browser's; on this instance
the two agree, and the ruling named `Intl.NumberFormat`.

The expanded tail of the fold is a text run of names with no counts, so
there is one call site, not two.

---

## N3. The record row's labels are Stash's own words

### Before and after, 103836 at 1600, dark

| the record row | owned, before | owned, after | Stash's own panel |
|---|---|---|---|
| line 1 | `Added` | **`Created At`** | `Created At:` |
| line 2 | `Updated` | **`Updated At`** | `Updated At:` |
| line 3 | `Code` | **`Studio Code`** | `Studio Code:` |
| line 4 | `Director` | **`Director`** | `Director:` |

Read back from the rendered panel (`.refract-sp-record .refract-sp-fact dt`
and `dd`), not from the source: after, the four rows read
`Created At | Feb 11, 2026, 04:09 PM`,
`Updated At | Jun 23, 2026, 10:30 PM`, `Studio Code | 100751`,
`Director | Laurent Sky`. The values are unchanged, including the
locale-aware date the panel already formatted correctly.

### What was built

`formattedMessage()` added to `pages-scene/src/plugin-api.ts`, a copy of
the helper `pages/`, `pages-studio/` and `pages-tag/` already carry, and a
four-line `Label` component in `DetailsPanel.tsx` that renders
`created_at`, `updated_at`, `scene_code` and `director` through it. Those
are the four ids Stash's own `SceneDetailPanel.tsx` uses at the released
tag v0.31.1, checked with `git show v0.31.1:` rather than against the
development checkout; `en-GB.json` at that tag gives them as `Created At`,
`Updated At`, `Studio Code` and `Director`, which is the English fallback
for a Stash that does not publish react-intl.

`scene_code` settles the wording question the review raised: `Code` on a
panel whose eyebrow is the studio's name reads as the scene's code when the
field is the studio's, and the shorter label is not worth the ambiguity.

The title case ("Created At", not "Created at") is Stash's catalogue and
not this panel's choice. 6.21's sentence case governs Refract's own words;
these four are Stash's, which is the whole point of the change, and a
panel that re-cased them would be writing its own labels again.

### What it costs, measured

Stash's labels are longer, so the record row wraps one line further and the
panel's other content moves. Against the scene-fixes-4 closing table, same
scene, same widths, dark:

| width | panel, before | panel, after | record row height | chips | disclosure | credit bottom |
|---|---|---|---|---|---|---|
| 390 | `0, 229.9, 390, 1167.2` | `0, 229.9, 390, 1211.2` | 61.1 | 24 = 24 | none | 1369.0 to 1413.0 |
| 600 | `0, 527.8, 600, 930.1` | **identical** | 44 | 24 = 24 | none | 1429.8 = 1429.8 |
| 807 | `20, 676.7, 767, 919.6` | **identical** | 44 | 24 = 24 | none | 1549.8 = 1549.8 |
| 968 | `20, 767.3, 928, 827.6` | **identical** | 44 | 24 = 24 | none | 1548.3 = 1548.3 |
| 1440 | `20, 89.8, 385, 890` | **identical** | 49.3 | 21 to **19** | "3 more tags" to **"5 more tags"** | 946.5 to 933.3 |
| 1600 | `20, 89.8, 385, 890` | **identical** | 49.3 | 21 to **19** | "3 more tags" to **"5 more tags"** | 946.5 to 933.3 |

The strip and the tab strip are identical to the tenth at all six widths
(`2, 333.9, 386, 86` and `2, 433.9, 386, 51.6` at 390;
`28.5, 198.3, 358, 38` and `28.5, 250.3, 358, 36.4` at 1600). No
horizontal overflow anywhere, document or pane, at any width.

At 390 the panel is content-height so it grows 44px; at 1440 and 1600 it is
fixed at 890 so the taller record takes two chips out of the lead row and
the credit foot rises 13.2px. The two chips are behind the disclosure, not
gone (P6), and the disclosure's own sentence follows the count, which is
why it reads "5 more tags" rather than "3".

**Light reads identical to dark to the tenth** at 1600 and at 390,
including the chip count, the disclosure's text and the credit bottom.

---

## After all three

Everything below is the final build, `dist/refract-scene.js`
`fcfcef6a49e5`, `dist/refract-scene.css` `f609bab866da`, with
`patchDropped: 1` on every run.

### The standby stage still leaves nothing in the document

Real clicks. The Edit door and the Merge door, at both widths:

| | Edit at 1600 | Edit at 390 | Merge at 1600 | Merge at 390 |
|---|---|---|---|---|
| nodes in our subtree | **0** | **0** | **0** | **0** |
| of those, painted | **0** | **0** | **0** | **0** |
| pointer-grid hits in our subtree | **0 of 2,560** | **0 of 768** | **0 of 2,560** | **0 of 768** |
| `.refract-sp-host` in the document | 1 | 1 | 1 | 1 |
| `body.refract-owned-scene` | absent | absent | absent | absent |
| `.scene-tabs` class list | Stash's | Stash's | Stash's | Stash's |
| `.modal.show` | 0 | 0 | 1 | 1 |

### Five Edit round trips, and the hand-back

103836 at 1600, dark, real clicks, a snapshot after each trip:

| | trip 0 | 1 | 2 | 3 | 4 | 5 | +2.5s |
|---|---|---|---|---|---|---|---|
| rating group children | 3 | 3 | 3 | 3 | 3 | 3 | 3 |
| favourite heart | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| visible strip controls | 9 | 9 | 9 | 9 | 9 | 9 | 9 |
| panels / marquees / hosts | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 | 1/1/1 |
| tag chips | 19 | 19 | 19 | 19 | 19 | 19 | 19 |
| nodes under `.scene-tabs` | 463 | 461 | 461 | 461 | 461 | 461 | 461 |
| document nodes | 1622 | 1623 | 1623 | 1623 | 1623 | 1623 | 1623 |
| `document.body` children | 13 | 13 | 13 | 13 | 13 | 13 | 13 |
| uncaught | 2 | 2 | 2 | 2 | 2 | 2 | 2 |

Against scene-fixes-4's own table the shape is identical and two numbers
moved for N2 and N3: 21 chips to 19, and 471 panel nodes to 461 (two chips
out of the lead row, the longer labels, and no structural change).

**Edit, and back**, and **Merge, and Cancel**, at both widths:

| | rating group | heart | strip controls | panels / marquees / hosts |
|---|---|---|---|---|
| 1600 at rest | 3 | 1 (`119.8, 206.3, 22, 22`) | 9 | 1/1/1 |
| 1600 during either hand-over | 1 | 0 | 8 | 0/0/1 |
| 1600 after Edit and back | **3** | **1** | **9** | 1/1/1 |
| 1600 1.5s after Merge Cancel | **3** | **1** | **9** | 1/1/1 |
| 1600 4.5s after Merge Cancel | **3** | **1** | **9** | 1/1/1 |
| 390 at rest | 3 | 1 (`23, 389.9, 22, 22`) | 9 | 1/1/1 |
| 390 after Edit and back | **3** | **1** | **9** | 1/1/1 |
| 390 1.5s and 4.5s after Merge Cancel | **3** | **1** | **9** | 1/1/1 |

### The tab keybinds still reach the tab state

Real key presses at 1600:

| key | active tab after | key |
|---|---|---|
| `a` | Details (`scene-details-panel`) | one panel, two uncaught |
| `k` | Markers (`scene-markers-panel`) | one panel, two uncaught |
| `i` | File Info (`scene-file-info-panel`) | one panel, two uncaught |
| `h` | History (`scene-history-panel`) | one panel, two uncaught |

### The fold, across a resize in both directions

`PROBE_RESIZE` walking through each size with a settle:

| | cold | after the crossing |
|---|---|---|
| 1600, after 390 to 1600 | `20, 89.8, 385, 890` / 19 chips / "5 more tags" / credit 933.3 / overflow 0, 0 | **identical** |
| 390, after 1600 to 390 | `0, 229.9, 390, 1211.2` / 24 chips / no disclosure / credit 1413.0 / overflow 0, 0 | **identical** |

### The sparse cases

Cold loads at 1600, dark, on the final build:

| scene | panel | chips | disclosure | credit bottom | pane / doc overflow | panels / marquees | uncaught |
|---|---|---|---|---|---|---|---|
| 17189 (nothing) | `20, 89.8, 385, 890` | 0 | none | absent | 0 / 0 | 1 / 1 | 2 |
| 2149 (a performer only) | `20, 89.8, 385, 890` | 0 | none | 425.6 | 0 / 0 | 1 / 1 | 2 |
| 10050 (a description only) | `20, 89.8, 385, 890` | 0 | none | absent | 0 / 0 | 1 / 1 | 2 |
| 17783 (1 tag, 1 performer) | `20, 89.8, 385, 890` | 1 | none | 518.6 | 0 / 0 | 1 / 1 | 2 |
| 63572 (4 markers) | `20, 89.8, 385, 890` | 3 | none | 518.6 | 0 / 0 | 1 / 1 | 2 |
| 146005 (a gallery) | `20, 89.8, 385, 890` | 0 | none | 425.6 | 0 / 0 | 1 / 1 | 2 |
| 32880 (138 tags) | `20, 89.8, 385, 890` | 25 | "113 more tags" | 946.1 | 0 / 0 | 1 / 1 | 2 |

Against scene-fixes-4's table the credit foot is 17.1px lower on each of
2149, 17783 and 63572 (408.5 to 425.6, 501.5 to 518.6), which is the
record row's extra wrapped line and nothing else; the sparse scenes with no
record at all are unchanged.

### Nothing was written

After the whole matrix, `{ configuration { ui } }` on :9998 holds **52**
`refract` keys and not one of them is an `own*`, a `webgl*` or a
`hideSceneMeta`; `refract.lightMode` and `refract.liteMode` both read `"0"`
and `refract.accent` reads `"purple"`. 103836 reads `title "Anal Sharing",
rating100 null, o_counter 0, play_count 0, organized false, code "100751",
director "Laurent Sky"` with its file path intact. The only swallowed
operation on any run is stash-tv's `ConfigurePlugin`, which the ledger
already records; the single `console.error` per load is Apollo complaining
about that swallow, and the two uncaught errors per load are
`stashUserscriptLibrary7dJx1qPFork` throwing
`findScene.performers is not iterable`, both of which the review recorded
as environmental and which read the same with the switch off.

The dev plugin `refract-zzzzzzz-sship-dev` was removed at the end of the
lane.

## What the overseer should know

1. **No CSS and no `refract.js` in this lane.** The deploy is
   `pages-scene/dist/refract-scene.js` alone;
   `pages-scene/dist/refract-scene.css` is byte-identical to what is
   already deployed (`f609bab866da`).
2. **The one-line `refract.js` change is still worth making, by someone who
   may deploy it.** `buildOperationMenuOverlay`'s
   `if (e.target === overlay)` means a press on the menu card's own face
   dismisses nothing on any surface the theme paints that overlay into
   (`.scene-tabs`, `.image-tabs`, `.gallery-tabs`). Changing it to "the
   press is not on an item" would close the fault once; this lane could not
   measure such a change, because measuring it needs the theme's deploy
   directory. The ledger row carries the detail.
3. **N3's labels cost two chips in the lead row at 1440 and 1600.** Stash's
   words are longer than the panel's were, which is the general shape of
   the shared localisation pass the ledger holds for the four
   `ActionBar.tsx` files: every one of those labels is longer in Stash's
   words too. Worth expecting rather than discovering.
4. **N4 from the review is not in this lane, and is already answered
   elsewhere.** The bottom dock covering the tab strip at 740 and 767 by 900
   is the theme's reservation on `.main.container-fluid`, which computes 0px
   on a scene route. `entity-pages` has moved from this lane's base
   `d8c85ee` to `385be52a` while this lane ran, and that range carries a
   `css/12_mobile.css` rule doubling the body class to win the reservation
   back on the scene, image and gallery routes, written against the same
   `:has(> .row > ...)` shape and naming the owned panel's root. So N4 is
   another lane's, it is built, and this lane changed nothing that touches
   it.

5. **What this lane measured, and what has moved since.** Every number here
   is against the DEPLOYED candidate (`refract.js` `1dfcb951511c`,
   `css/12_mobile.css` `b6e29423b18f`), which is the tree at this lane's
   base. `refract.js`, `css/01_tokens.css` and `css/12_mobile.css` have all
   moved on `entity-pages` since, and two of the three are files this
   surface loads; nobody has touched `pages-scene/`, so this branch merges
   clean, but the panel's geometry at 740 and 767 will be the dock rule's
   once the theme redeploys.
6. **The rig fault above is the lane's most transferable finding.** A hung
   probe of your OWN makes the next run attach to its browser, and the
   output looks like a plausible measurement of a panel that has gone mad.
   `mine-clear.ps1` and the `CONTAMINATED` check in `summarise.py` are five
   lines each and belong in the shared harness.
