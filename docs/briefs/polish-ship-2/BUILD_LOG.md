# polish-ship-2

One theme CSS ruling from the 1.25.0 release gate: `prefers-reduced-transparency`
means no `backdrop-filter` anywhere, the same strip lite mode applies, and the
six elements `polish-ship` counted as survivors are to go along with anything
else on any page. The ledger row
(`docs/briefs/owned-pages/LEDGER.md`, the reduced-transparency row) is closed.

Worktree `C:\Users\ethork\Projects\stash-refract-polishship2`, branch
`polish-ship-2` off `entity-pages` at `385be52`. Probe port 9252,
`PROBE_LANE=polish-ship-2`, the write guard on every run. No bundle: this lane's
whole surface is one stylesheet.

## Commits

| hash | what |
|---|---|
| `210c339` | the ladder goes to `none` under the media feature, plus one universal arm |
| this commit | the build log, and three ledger rows |

## The rig

The deploy directory belongs to the overseer, so the candidate reached the
browser through `polish-ship`'s swap proxy (itself `polish-4`'s): pass everything
through to the authproxy on `:9998` and, on the two concatenated plugin
endpoints (`/plugin/refract/javascript`, `/plugin/refract/css`), replace each
named file's deployed bytes with this lane's. A match count that is not 1 fails
the request with a 500 rather than serving a bundle that is quietly half this
build. This lane's copy runs on `:9357`.

**The deployed build is older than this branch, so "before" is not the deployed
build.** `C:\Users\ethork\.stash\plugins\refract` holds `entity-pages` at
`e95e56f`, which predates `polish-ship`'s merge: `refract.js`, `01_tokens.css`,
`12_mobile.css`, `pages/dist/refract-pages.js` and `pages/dist/refract-pages.css`
all differ from this tree, and the deployed `01_tokens.css` does not carry
`polish-ship`'s badge arm at all. Measuring it as "before" would have credited
this change with four badges `polish-ship` had already closed. So the proxy
overrides all five of those files plus `15_lite.css`, which makes the private
build equal to this worktree, and the before and after runs are the same private
build with this lane's hunk in or out (`pick.sh base` / `pick.sh after`). The
deploy directory was never written to.

Two traps, both paid for here:

- **The runner's "build measured" line fingerprints the WORKTREE, not what the
  proxy serves**, so after `pick.sh base` it still prints the hash of the tree
  with the change in it. `polish-4` wrote this down and it still cost a confused
  minute; the serve dir's own hash is printed by `pick.sh` for that reason.
- **Line endings change computed values.** The first "before" copy came from
  `git show HEAD:css/01_tokens.css`, which is LF, while the worktree file is
  CRLF. A multi-line custom property keeps its newlines in its computed value,
  so `--shadow-navbar` and `--shadow-inset-track` showed up as "changed" in the
  computed-style census with identical text on both sides. Converting the base
  copy to CRLF removed both, and nothing else moved.

## 1. The cascade, and why another arm was the wrong answer

Four rounds answered this feature one surface at a time. The block in
`01_tokens.css` names eight glass SURFACES (`.navbar`, `.card`, `.grid-card`,
`.dropdown-menu`, `.modal-content`, `.toast`, `.detail-header`,
`.detail-group`), review4 found the playing card's four stat badges outside that
list, `polish-ship` added a ninth arm for them, and the review filed six
survivors. Reading the sheets rather than the page says why that was never going
to end:

- The theme has **48 `!important` blur declarations**, and their specificity runs
  from (0,2,1) to **(0,5,1)**. The top of that range is two rules that are live
  on ordinary list pages: `04_filters.css:19` (`.dropdown-menu.show.bg-secondary.text-white`)
  and `09_buttons.css:295` (the sort-by button in the filter toolbar).
- `15_lite.css:24`, the strip this ruling asks to match, is (0,2,1). So a
  universal arm written at "the specificity lite has" would have lost to the
  sort-by button on `/performers` and `/scenes`, and one written to win would
  have had to start at (0,6,1) and grow again for the next rule anyone adds.

**Lite mode does not actually reach zero either**, which is the measurement that
settled the shape of the fix. `/performers` at 1440 dark with `refract.liteMode`
pinned on `Storage.prototype` so the class is held at boot: **2** elements keep a
blur, `button.dropdown-toggle.btn.btn-secondary` at `blur(14px)`
(`09_buttons.css:295`, (0,5,1)) and one `div.pagination.btn-group` at
`blur(24px)` (`09_buttons.css:662`, the floating pager capsule, (0,3,1)). Both
out-specify lite's universal rule. "The same strip lite applies" and "all 0" are
therefore not the same instruction, and matching lite exactly would have
delivered 2, not 0. Filed in the ledger for the overseer; not fixed here,
because the ruling was about reduced transparency and a second mode moving at the
gate is a second thing to re-measure.

## 2. The fix: turn the ladder off, then one arm for the literals

`DESIGN_SYSTEM.md` 3.2 says blur is a fixed ladder and never a free parameter,
and the code keeps that promise: **215 of the theme's 226 blur declarations read
a token** (109 on `backdrop-filter`, 106 on the `-webkit-` alias), including
every `!important` one. A custom property is substituted before the cascade can
argue about the declaration that used it, so the whole contest disappears if the
ladder itself goes to `none` under the media feature. That is mechanism one, and
it is two lines of vocabulary in the block that already turns the two glass
fills opaque.

Eleven declarations, on six surfaces, write a literal `blur()` instead: the
scene player's one pill (`06_scene_player.css:1100`), the card back's frost and
the photo picker's backdrop and panel (`16_playing_card.css:1432`, `:2139`,
`:2153`), and two `blur(0px)` scrims in `12_mobile.css` that are no-ops already.
**Not one of them is `!important`**, so mechanism two is a single universal arm
that wins on importance alone and never needs weight:

```css
body.stash-liquid-glass.stash-liquid-glass *,
body.stash-liquid-glass.stash-liquid-glass *::before,
body.stash-liquid-glass.stash-liquid-glass *::after {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
}
```

That is (0,2,1), exactly `15_lite.css:24`'s, with the body class doubled because
a media feature gives nothing to add to the chain; the same two declarations lite
uses, and no new `!important` anywhere.

**The eight-surface list and `polish-ship`'s badge arm are kept**, with a note
beside each saying the ladder now covers them and neither is load-bearing. They
are the record of which surfaces this block used to answer and of how each one
was lost, which is worth more to the next reader than eight fewer lines.

## 3. What it measures

Every element whose computed `backdrop-filter` is not `none`, plus the
`::before` and `::after` pseudo-elements that are actually generated (a
`content: ""` pseudo with a blur is a real blurred box: the filter toolbar's
pill is painted that way). One cold load per cell at 1440 dark, the write guard
on every one, `PROBE_MEDIA="prefers-reduced-transparency:reduce"`.

| route | before | after |
|---|---|---|
| `/settings?tab=interface`, inside `#refract-settings-section` | **6** | **0** |
| `/settings?tab=interface`, whole document | **19** | **0** |
| `/performers`, canvas grid on | **13** + 1 pseudo | **0** + 0 |
| `/performers`, canvas grid "0" | **64** + 1 pseudo | **0** + 0 |
| `/scenes` | **57** + 1 pseudo | **0** + 0 |
| `/performers/257` | **64** + 1 pseudo | **0** + 0 |
| `/scenes/103836` | **217** | **0** |
| `/` | **9** | **0** |

The `/performers` pair is on `?sortby=name&sortdir=asc`, because the saved filter
for that route is a random sort and two runs otherwise draw different performers:
3,575 nodes and 40 cards on both sides of that row, 916 and 20 on the canvas row.

The six the review filed are all in the settings figure and all gone:
`span.stash-duration-pill`, `div.stash-performer-popup`, two
`div.refract-pc-tier-label`, `button.adv-favourite-btn` and
`button.refract-card-flip-btn`. What the wider counts add is how much the
per-surface contract was missing away from that panel:

- `/scenes`: 40 Advanced Rating favourite buttons, Stash 0.31's whole sidebar
  (12 panels), the sort-by button, two pagination capsules and the category
  browser.
- `/scenes/103836`: **196** `span.scrubber-item-time` on the scrubber, the
  control bar, the volume panel, five menus, two time tooltips, the source pill
  and the panel itself.
- `/performers/257`: the 40 favourite buttons, both flip buttons, a tier label,
  the tag editor, the sidebar and the pager.
- `/`: eight favourite buttons and the category browser.

**Plain dark, with the feature off, is unchanged.** Same cells, no emulation,
base and after:

| route | before | after |
|---|---|---|
| `/settings?tab=interface` | 70 (section 13) | 70 (section 13) |
| `/performers`, canvas grid on | 14 + 1 pseudo | 14 + 1 pseudo |
| `/performers`, canvas grid "0" | 217 + 1 pseudo | 217 + 1 pseudo |
| `/scenes` | 58 + 1 pseudo | 58 + 1 pseudo |
| `/performers/257` | 69 + 1 pseudo | 69 + 1 pseudo |
| `/scenes/103836` | 218 | 218 |
| `/` | 10 | 10 |

The `/performers` grid-off row is the deterministic sort again, and on that URL
the two lists are identical selector by selector and count by count (3,578
nodes both sides). On the random sort the same cell read 216 and 213 with 239
nodes of difference, and the diff was which performers had an empty stats badge:
a page-content difference that looks exactly like a style change until the sort
is pinned. Worth keeping in mind on any list route.

Zero console errors on every run on every route except `/scenes/103836`, which
reports the same **2** on both builds: `stashUserscriptLibrary7dJx1qPFork`'s
`data.data.findScene.performers is not iterable`, already in the ledger. One
swallowed write per load, the `ConfigurePlugin` every load fires; the home route
also swallowed the `configureUISetting` sync for the seeded grid key, which is
the guard doing its job.

## 4. The computed-style census on /performers/257

The ruling asked that nothing else in any element's computed style move. Reading
the sheet cannot answer that, so: for every rendered element, every one of the
696 computed properties Chrome enumerates, folded into one hash per property
(elements, `::before` and `::after` separately) plus a structure hash that
proves the two runs had the same DOM. A property whose value changed on any
element changes its hash.

**The instrument needed three corrections before it could say anything**, and
all three are noise floors that would wreck any future census on this page:

1. **Animations in flight.** Two runs of the SAME build differed in 45
   properties: `transform`, `scale`, `translate`, `box-shadow`, the colours and
   the geometry, all of it the tier cards mid-animation. A prescript freezes
   them, and a universal `animation: none !important` sheet is not enough
   (three properties kept moving, because those animations are declared
   `!important` above a universal rule's weight) - `getAnimations()`, seek to 0,
   pause, on an interval, does not care about the cascade.
2. **The heart halo is a random number generator.** It picks a variant class per
   load (`refract-heart-halo-v2` against `v4`) and its 28
   `span.refract-heart-twinkle` carry randomised inline `left`, `top`,
   `font-size`, `color`, `text-shadow` and `--dl` / `--dur` / `--op` / `--rot`.
   Excluded, 30 elements, and counted in the output.
3. **A `SCRIPT` node that is there on some loads and not others.** The census is
   keyed by document order, so one extra head node shifted every element after
   it and reported all 696 properties as changed. Head elements are not
   rendered; excluded, 138 of them.

With those three, the noise floor is **zero**: base against base, 0 of 696 in
all three scopes; after against after, 0 of 696 in all three scopes; 1,317
rendered elements and the same structure hash on all four runs.

| scope | properties | differing, base against after |
|---|---|---|
| elements | 696 | **13**: the twelve blur tokens, and `backdrop-filter` |
| `::before` | 696 | **13**: the same twelve, and `backdrop-filter` |
| `::after` | 696 | **12**: the twelve tokens only |

So the only thing that moves is the mechanism and its intended effect. Nothing
else on the page changes at all. (`-webkit-backdrop-filter` is not enumerated
separately by Chrome's computed style list; the element counts in section 3 read
both and agree.)

## 5. What this lane did not do, and why

- **Lite mode's own two survivors.** Section 1. Filed in the ledger with the
  rules, the specificities and the two-line cure. The ruling was about reduced
  transparency.
- **`DESIGN_SYSTEM.md` 3.2's sentence**, which still says the feature drops blur
  "from the named surface classes". That is now wrong, it is one sentence, and
  the file belongs to the foundations lane. Filed in the ledger.
- **Deleting the eight-surface list and the badge arm.** Section 2: kept as the
  record, noted as not load-bearing.
- **`01_tokens.css` is the foundations lane's file** by `CLAUDE.md`'s lane
  table, and this lane edited it for the same reason `polish-ship` did: the
  ruling names the reduced-transparency block and that block lives there. **No
  token was added**, so the token-deploy rule does not apply; twelve existing
  tokens take a different value inside one media query. Flagged for the
  overseer.
- **`refract.yml` stays at 1.25.0.** Not touched, and neither is `refract.js`
  (`node --check` and `tools/lint/run.sh` exit 0 on it before each commit).
- **Light mode, lite mode and the five widths under the feature.** Every figure
  here is 1440 dark. The change is inside a media query that no body class
  gates, so light and lite inherit it, but they were not measured; the mobile
  toolbar pill's own `!important` blur at (0,2,2) in `12_mobile.css:1811` is
  tokened, so the ladder reaches it, and that is a reading of the sheet rather
  than a measurement.
- **A real touch device and a headed browser.** Headless Chrome at DPR 1
  throughout, 66 runs (62 of them kept as files under this lane's scratch).

## The deploy changed mid-lane, and what was re-measured because of it

At 13:58 the overseer deployed `entity-pages` at `e2e9c0a`, which replaced the
deploy directory's `01_tokens.css` with this branch's base and brought eleven
bundle dist files forward. The swap proxy reads the deployed bytes on every
request and fails the request with a 500 when they are not found exactly once,
so a stale override cannot be served silently, and every run here either matched
or did not happen. Three things were still re-measured rather than argued about,
because the change landed between the census runs:

- The whole computed-style census again, four runs, entirely after the redeploy
  and on the final bytes: base against base 0 of 696 in all three scopes, after
  against after 0, and both base-against-after pairs the same thirteen.
  Section 4's numbers are those runs.
- `/scenes` and `/performers/257` under the feature on the base build again:
  **57** + 1 pseudo and **64** + 1 pseudo, identical to the pre-deploy reading.
- The three bundle stylesheets the proxy does NOT override and the deploy moved
  (`grid-entities`, `pages-group`, `pages-studio`). None of them contains a blur
  declaration at all in the deployed copy: two `backdrop-filter: none
  !important`, two `none`, and three comments. So nothing a newer bundle did
  could have removed a blur this change is being credited with.

## Server state

Read after the last run: **52** `refract.*` keys in `configuration.ui`,
`refract.accent` still `purple`, `refract.lightMode` `0`, `refract.liteMode`
`0`, and no `own*`, no `webgl*` and no `*Open`. The same 52 `polish-ship`
recorded. Nothing this lane did reached the server; every run carried the guard.
