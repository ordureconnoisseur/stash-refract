# Owned performer page: the third round of fixes

The lane that answers finding 1 of `docs/briefs/review3-performer/REVIEW.md`.
Worktree `Projects\stash-refract-perffix3`, branch `performer-fixes-3`, off
`entity-pages`. The brief named 4cf1575; `entity-pages` had moved to cf5381b
by the time the worktree was cut, and the four commits between the two are
review documents only (`git log --oneline 4cf1575..cf5381b`), so the branch
is off cf5381b and carries 4cf1575 inside it.

Findings 2 and 3 are other lanes' (studio-fixes-3 has `.refract-pr-more`'s
light hover, polish-3 has the card flip button) and nothing here touches
them.

---

## The rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 on :9999, read through the auth proxy on :9998, the user's REAL database |
| Probe port | 9250, own copies of `probe.js` and `stamped.sh` with 9223 changed to 9250 and nothing else, plus a copy of `tools/measure/entity/` |
| `PROBE_LANE` | `performer-fixes-3` |
| Build fingerprint | `cf42ddf8e881` on every run in this log, the same one review round 3 reported, so the theme's own files never changed underneath a measurement |
| Prescripts | `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, then exactly one seed (`pre-own-on`, locked on `Storage.prototype`), then `pre-solo` |
| Dev plugin | `refract-perffix3-dev` (JS only) |
| Theme deploy dir | never written |

**One dev plugin, not two.** The theme already ships this bundle, so the JS
dev plugin needs an id that sorts after `refract`: Stash serves plugin
scripts in descending id order, `refract-perffix3-dev` therefore loads first
and its `patch.instead` is `fns[0]`, which wins a first-registered-wins
chain. `pre-solo.js` drops every later `PerformerPage` registration so that
`next` is Stash's own component rather than the theme's older copy of this
bundle; every run in this log reported `dropped: 1`, which is the rig saying
which world it measured. No CSS dev plugin was needed: this lane changes no
CSS, and `pages/dist/refract-pages.css` is byte-identical to the branch base
with carriage returns stripped from both sides.

**Real input.** Every click called a click below was `PROBE_DRAG="x,y,0,0,2"`,
a real `Input.dispatchMouseEvent` press and release. Where a run needed a
form open before the real click could land on Cancel or Save, a setup
prescript opened it and the control under test still took the real pointer;
that is review round 3's own method, and the shared probe has no multi-click
step. The loop runs that repeat a round trip five times drive both ends from
the page, which is a stability check rather than a control test, and they are
labelled as such.

**Nothing was written.** The only entity mutation any run fired was the
guarded Save, refused: `findPerformer(id:265)` still reads
`hair_color: "Black"` with `updated_at 2026-08-14T18:11:45+01:00` after the
whole matrix. The only other swallowed write on any run is stash-tv's
`ConfigurePlugin`, which the ledger already records. After the matrix,
`{ configuration { ui } }` on :9998 holds no `own*` key.

---

## F1. A hand-back destroyed the Advanced Rating button

**Commit `0068fff`.** `pages/src/performer/PerformerRoute.tsx`,
`pages/src/performer/Band.tsx`, `pages/src/performer/StandingRow.tsx`.

### What was wrong

`PerformerRoute` returned early when it handed over, so the whole owned tree
including the band was unmounted and a fresh one mounted on the way back.
Advanced Rating appends its trigger inside `.quality-group` with
`insertAdjacentElement` and re-injects only when `stash:location` reports a
CHANGED `window.location.pathname` (`performer-rating-ui.js`,
`onLocationChange`); a hand-over changes no path, so the node was destroyed
and nothing put it back until the user happened to navigate.

Reproduced on the branch base, performer 265 at 1600, dark, real pointer
clicks:

| State | Nodes under `#performer-page` | `#perf-rating-trigger` |
|---|---|---|
| Owned page, fresh | 629 | present, reads `★8` |
| After Edit and a real click on Cancel | **623** | **absent** |
| After Edit, a dirtied field and a real click on Save | **623** | **absent** |
| After More actions and a real click on the return control | **623** | **absent** |

Five Edit and Cancel round trips on the base build: 623 at every one of the
five, the button absent at every one of the five, so it never recovers on
its own. Same for five More actions round trips.

### Why re-dispatching the signal cannot work

The ruling offered re-firing the plugin's signal as the fallback. It does not
reach this plugin. `onLocationChange` reads `window.location.pathname`
itself, matches it against `/\/performers\/(\d+)/`, and acts only when it
differs from its own `lastPath`. A hand-over leaves the path alone, so no
event this page can dispatch looks like a route change, and `lastPath` is
module-private. That is why the answer is in the page rather than in a
signal.

### What was built

Two flags where there was one. `mounted` is whether the page's tree exists;
`owning` is whether it is the page on screen. They differ for exactly the
length of a hand-over.

The route's return became three fixed slots in one fragment rather than an
early return, because React reconciles a fragment's children by position and
an early return changes the tree's top-level type, which is the unmount. Slot
one is the return control, slot two is Stash's page, slot three is ours.

Slot three renders through `createPortal` into a container the route creates
once (`useStandbyStage`). A layout effect appends that container to a
`display: contents` host element React renders in Stash's tree while we own
the page, and removes it from the document while we do not. The container is
ours, not React's, so moving it does not desync a fiber (CLAUDE.md's rule is
about nodes React manages); its children are React's and are reconciled
normally whether it is attached or not. React 17 binds its delegated
listeners to a portal container as well as to the root, so a control inside
the page behaves the same in both states.

While on standby the tree also stands down from everything global: the tabs
unmount, because they are Stash's own panels and Stash is rendering its own
copies; the rating keybinds are released, because a keybind is global and
Stash's page binds the same keys; the title effect gives the title back; and
the band's truncation measure stops, because a box that is not in the
document measures 0 against 0 and would take the name's `title` attribute off
and leave it off.

### Why `display: none` was not the answer

It was built first, and measured, and it is worse. A hidden copy is still a
copy, and the plugins on this page find each other by asking the document a
question:

- Ascension stops when `#hon-battle-rank-badge` exists anywhere in the
  document, and performerSource stops when its own `#psrc-wrap` does. With
  the band hidden, both nodes stayed inside it and never re-homed.
- performerSource also takes the first `.details-edit` it finds, and the
  band's extension host (route map item 9) carries that class.

Measured on 265 at 1600 during an Edit hand-over, against the base build's
same frame: Stash's own edit header lost `RANK #98 of 492`, Ascension's
record pill, and performerSource's `Better image…` and `Back image…` buttons.
The two frames differ at **PSNR 22.99 dB**. Trading one control lost after a
hand-over for three lost during it is not a fix. With the container lifted
out of the document instead, the same comparison is **PSNR 75.19 dB**, which
is image-decode noise: the hand-over frame is the frame it always was.

Shots: `shots/before-handover-edit.png` (base build),
`shots/standby-hidden-handover-edit.png` (the `display: none` attempt, with
the badge, the pill and both buttons missing) and
`shots/after-handover-edit.png` (shipped).

### The document during a hand-over

265 at 1600, dark, Stash's edit form up, the shipped build:

| | Base build | `display: none` attempt | Shipped |
|---|---|---|---|
| `.refract-pr` in the document | absent | present | **absent** |
| `.refract-pr-band` count | 0 | 1 | **0** |
| `#performer-page` count | 1 (Stash's) | 1 (Stash's; ours drops the id) | **1 (Stash's)** |
| Nodes in our subtree | 0 | 291 | **0** |
| Of those, painted | 0 | 0 | 0 |
| Of those, with a non-zero box | 0 | 0 | 0 |
| Pointer grid hits in our subtree, 2,560 sample points across the viewport | 0 | 0 | **0** |
| `#perf-rating-trigger` in the document | absent | present, unpainted, inside our hidden `.quality-group` | absent |
| Our tabs mounted | 0 | 0 | 0 |

So the hand-over hides the band completely, twice over: nothing of ours is in
the document, and the root of the standby tree also carries an inline
`display: none` and drops the id, which is belt and braces against a future
React deferring the layout effect.

### The hand-back

265 at 1600, dark, real pointer clicks on the returning control:

| Hand-back | Base | Shipped |
|---|---|---|
| Edit then Cancel | 623 nodes, button **absent** | **629 nodes, button present and visible** |
| Edit, dirtied `hair_color`, then Save (guarded) | 623, **absent**, `PerformerUpdate` swallowed | **629, present**, `PerformerUpdate` swallowed |
| More actions then the return control | 623, **absent** | **629, present** |

At every one of the three the page ends `owned: true`, one `.refract-pr-band`,
one `.quality-group`, one `#performer-page`, no `.detail-header`, no return
control left behind and zero errors.

**And the button works.** A real pointer click on it after Edit and Cancel
opens Advanced Rating's own modal: overlay `1600 x 1000`, heading
`Performer Ratings 8 criteria · 0 rated · 8 unrated`, `elementFromPoint` at
the button's centre returns `DIV.adv-rating-modal-overlay`. A real click on a
fresh page returns exactly the same reading. The click itself fires no
mutation, which corrects the brief: the only swallowed operation on either
run is stash-tv's `ConfigurePlugin`, and opening the modal writes nothing.
The button's box is `[1500, 221, 56, 24]` and its parent is `quality-group`
in both cases.

### Five round trips, twice

265 at 1600, dark, the round trip driven five times from the page, snapshot
after each:

| | Base, trips 1 to 5 | Shipped, trips 1 to 5 |
|---|---|---|
| Nodes | 623, 623, 623, 623, 623 | **629, 629, 629, 629, 629** |
| `#perf-rating-trigger` | 0, 0, 0, 0, 0 | **1, 1, 1, 1, 1** |
| `.refract-pr-band` | 1 each | 1 each |
| `.refract-pr` | 1 each | 1 each |
| `.refract-pr-host` / `.refract-pr-stage` | n/a | 1 / 1 each |
| `.quality-group` | 1 each | 1 each |
| `#hon-battle-rank-badge` | 1 each | 1 each |
| `.psrc-wrap` | 1 each | 1 each |
| `document.body` children | 13 each | 13 each |
| Tabs | 6 each | 6 each |
| Uncaught errors | 0 | 0 |

The More actions round trip, five times, reads the same both ways. So no
duplicate band, no second host, no orphan at body level, and nothing
accumulates.

### The cost, measured

None that a pixel can see. The host element is `display: contents`, so it is
an address rather than a box, and every rect on the page is unchanged.
Performer 257, dark, base against shipped, comparing `#performer-page`, the
band, the card slot, the head, the title row, the action row, the standing
row, the quality group, the meter strip, the details body, the tag row, the
tab bar, the rating button, the node count and horizontal overflow:

| Width | 1600 | 1440 | 968 | 807 | 600 | 390 |
|---|---|---|---|---|---|---|
| Result | identical | identical | identical | identical | identical | identical |

Node count 4,027 at every width in both builds, no horizontal overflow at any
of the twelve steps, zero errors at any of them.

---

## What else was checked

**Five cold loads, twice.** 265 at 1600 dark: 629 nodes, one band, one
quality group, the button present with four of its nodes, zero errors, five
times out of five. 257 at 1600 dark: 4,027 nodes, band `[27, 76.8, 1546,
1002.6]`, no horizontal overflow, zero errors, five times out of five.

**Every entity the review used, fresh.** 257 4,027, 513 3,245, 775 269, 1358
898, 265 629, all with the button present and zero errors, which are the
review's own counts.

**Five round trips on every one of them**, snapshot after each: 257 4,027,
1358 898, 775 269 (the sparse case, whose band draws no read-out plate), 265
at 390 630 and 265 in light 629. Constant at every trip, one band, one host,
one stage, one button, one Ascension badge, one performerSource wrap, 13 body
children, six tabs, zero errors. 257 also ran five More actions round trips
with the same result.

**Tab navigation after a hand-back.** 257, one Edit and Cancel round trip and
then Scenes to Galleries to Images to Groups to Appears With and back to
Scenes: URL correct at every step, `owned: true` at every step, Stash's
toolbar present at every step, the button present at every step, one stage at
every step, zero errors. Node counts 4,027 / 557 / 555 / 515 / 2,021 / 4,027,
which are the review's.

**The `e` keybind is taken back.** After an Edit and Cancel round trip, a real
`e` keypress opens Stash's form again (`detail-header edit full-width
refract-pe`, 33 inputs). The claim is released on the way over and taken again
on the way back, so the key belongs to whichever page is on screen.

**The name's truncation backstop survives a round trip.** Performer 970 at
320, the case performer-fixes-2 built for: name 231 wide, `scrollWidth` 257,
truncated, `title="Miss Lith Toilet Clips"` at rest and after each of three
Edit and Cancel round trips. The measure is gated on `owned` for exactly this
reason: a box that is not in the document reads 0 against 0, which looks like
"not clipped" and would take the attribute off.

**The theme's own page is untouched.** Switch off: 265 reads 628 nodes with
no band and the button present, 257 reads 4,034, and Edit then a real click on
Cancel leaves 265 at 628 with the button still present. Those are the
review's numbers for the patched page, and nothing in this lane can reach it:
with the switch off `mounted` is false and the bundle renders nothing.

**Nothing was written.** After the whole matrix,
`{ configuration { ui } }` on :9998 holds 52 `refract` keys and not one
`own*`, `webgl*`, `lightMode` or `liteMode` among them, and
`findPerformer(id:265)` still reads `hair_color: "Black"` with
`updated_at 2026-08-14T18:11:45+01:00`.

---

## What this lane did not do

- **Findings 2 and 3 are other lanes'** and were not touched:
  `.refract-pr-more`'s light hover is studio-fixes-3's, the card flip
  button's touch band is polish-3's.
- **The other four owned pages.** The scene, studio, tag and group hand-backs
  have the same shape and want the same answer, and that is a ledger row
  rather than four copies of `useStandbyStage`. See LEDGER.md.
- **A Stash without the plugins.** This defect is plugin-conditional by
  definition: it needs Advanced Rating installed to be visible at all. The
  fix is not, and the geometry sweep is the evidence that it costs a Stash
  without them nothing.
- **Browser back and forward across a hand-over.** `history.back()` from
  inside the evaluate invalidates the execution context in this rig, which is
  the same limit review round 3 recorded, and the shared probe has no step
  for it.

---

## What the template got wrong for this page

- **The shared probe has no multi-click step.** `PROBE_DRAG` presses once.
  Every hand-back needs two clicks, one to go and one to come back, and the
  review lane met this too. The way through is a setup prescript for the
  first click and the real pointer for the control under test, which is what
  this lane did; a `PROBE_STEPS` step in `tools/measure/probe.js` would let
  both ends be real, and the performer-fixes-2 lane wrote one privately
  rather than landing it.
- **`pgrep` is not on this machine**, so a "wait for the other batch" loop
  written the obvious way returns immediately and two probes end up sharing
  port 9250. `stamped.sh`'s stamp, mode and path assertions mean the result
  is a retry rather than a wrong number, which is the harness doing its job.
