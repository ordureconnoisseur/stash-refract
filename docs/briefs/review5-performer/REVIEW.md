# Owned performer page: review round 5, the release gate

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`, served by the user's real Stash
behind the auth proxy on `http://localhost:9998`.

`DEPLOYED_FROM.txt` tail reads `FULL TREE e95e56f entity-pages (overseer,
v1.25.0 candidate, inventory complete, defaults on) 2026-09-12 10:33`, parity
50/50, and the deploy is that tree: every one of the **43 shipped files**
(`refract.js`, `refract.yml`, all `css/*.css`, all `pages*/dist/*`, the fonts)
hashes identically between `git show e95e56f:<path>` and the deployed copy with
carriage returns stripped. `refract.js` is `98301733d650`;
`pages/dist/refract-pages.js` is `b671166c80d8`; `pages/dist/refract-pages.css`
is `c1f2acfc0769`. The harness fingerprint of `refract.js` plus every
`css/*.css` was `17f0074e7687` on every run in this report and never changed
mid-session. `C:\Users\ethork\.stash\plugins\` holds no `refract-*-dev`
directory, so this is the shipped bundle.

Lane `review5-performer`, probe port 9247, own copies of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9247 and nothing else, plus a copy of `tools/measure/entity/` so `stamped.sh`
can find `pre-light.js`. Verified by diffing the copies back against the
originals with the port substituted: only the port differs. No private copy of
any probe step was written. Every click is a real `Input.dispatchMouseEvent`
press and release through the shared probe's `PROBE_ACTIONS` `clickSel` or
`click` step; every hover is `PROBE_HOVER` or an actions `move`; every keypress
is `PROBE_KEYS`; every resize is a `PROBE_ACTIONS` `resize` step or
`PROBE_RESIZE`.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, and then **no seed at all** for the primary runs, which is the
stranger's first load. `pre-own-off.js` was used for the theme comparison and
`pre-own-on.js` only to prove an explicit `"1"` behaves like unset.
`entity/pre-light.js` and `pre-lite.js` were added where the run needed them.

**Nothing was written.** After the whole matrix,
`{ configuration { ui } }` on :9998 holds `refract` as an object of **52
subkeys and not one `own*` or `webgl*` among them**, so there was nothing to
remove. `findPerformer(id:257)` still reads `rating100: 95`, `favorite: true`,
`updated_at 2026-08-14T18:12:32+01:00` after guarded `r` `3` and `f`
keypresses that put `PerformerUpdate {rating100:60}` and
`{favorite:false}` on the wire; `findPerformer(id:265)` still reads
`hair_color: "Black"`, `updated_at 2026-08-14T18:11:45+01:00`. The only
unguarded write on any run is stash-tv's `ConfigurePlugin`, which is the
"swallowed: 1" the ledger records, and the single `console.error` per load is
Apollo complaining that the guard swallowed it.

Entities: 257 (August Ames, rich, ranked, 14 tiles, 8 meters, 9 tag chips, 3
aliases, 262 scenes), 265 (Ai Uehara, ranked), 513 (Knkykttn97, one tile,
unranked), 775 (Alehia, sparse), 970 (Miss Lith Toilet Clips, the longest
name), 1358 (Cherry Kiss, twelve aliases, unranked).

---

## 1. Verdict

**The switch is safe to ship as the default on everything it does, and it is
not yet at parity with the 1.24 page on everything a stranger can see:** with
no key set, five cold loads of 257 are identical to the node (1,098 elements
under `#performer-page`, 414 in the band, band `[27, 76.8, 1546, 1002.6]`),
five Edit round trips and five More actions round trips on 265 end at 489/290
with Ascension, performerSource and the Advanced Rating trigger all present
every time, five route round trips leave nothing behind, seventy-two resize
steps across twelve sweeps throw nothing and overflow nowhere, every tier
(light, lite, reduced motion, reduced transparency) has a defined answer, the
worst contrast on the band is 4.97:1, every control carries the house focus
ring, and an explicit `"1"` reads identically to unset. **Two things the 1.24
page offers are missing and neither is named in the switch's help text**: the
header photo flip, which on the theme's page is an always-visible tab that
turns the portrait over onto a second image, and the lightbox, which on the
theme's page opens the profile photograph at full size from a click on it. What
would embarrass the author first is that the page's own plan wrote the rule
that catches this, in `PERFORMER_ROUTE_MAP.md`: "default flips only after a
release with zero reports and after slice 2 (the flip) lands, because a default
that loses the flip tab would violate P6", and the flip *tab* survived while
the picture behind it did not.

Everything else the two pages do is at parity or better on the owned one: the
imperial weight is back, the age tile says 23 (age at death) where the theme's
card strip still says 32, the read-out grid replaces a collapse, the seventeen
tags are drawn as eight meters and nine chips instead of a "9 tags" toggle, the
destructive dialogs now open on Cancel, Escape ends the hand-over, and the 44px
floor holds at 390 on every control the page draws.

---

## 2. Re-verification of round 4

Round 4's three findings, its carried items, and the build-log claims the
prompt named, by their own steps and numbers. "My number" is my own measurement
on this build.

### The round-4 findings

| R4 | Finding | Status | What I measured |
|---|---|---|---|
| N1 | The band drew Ascension's rank pill reading "Unranked" | **closed** | 513, 1358 and 775 at 1600 dark, no key set: `#hon-battle-rank-badge` computes `display: none`, box `[0, 0, 0, 0]`, `elementFromPoint` at its position returns `null`, and `.quality-group` measures **208.7 x 24** on all three, which is the exact number round 4 read on the *theme's* page. 513 in genuine light mode reads `display: none` too. The standing rows still say `SCENES 124`, `SCENES 6 ACTIVE 2011 to now` and `SCENES 0` with no Ranking cell, so the rank is now stated once or not at all, which is what `StandingRow.tsx` says it wants. On the ranked ones the id lands on the page card's compact badge (257 `[364.7, 559.9, 30, 11.5]` reading `15`), unchanged, and that is the card recipe's badge rather than the band's. See the residual in section 3 |
| N2 | The Advanced Rating button is missing from the header during a hand-over | **still open, accepted and ledgered** | 265 at 1600 dark, real pointer clicks. Edit door, five times: `#perf-rating-trigger` **0**, `#hon-battle-rank-badge` 1, `.psrc-btn` 2, `.quality-group` 1, `.rating-stars` 1, header class `detail-header edit full-width refract-pe`. More actions door, five times: `#perf-rating-trigger` **0** with header class `detail-header full-width refract-ph refract-ph-hang`, which is the class string the theme's page carries at rest *with* the trigger. It is 1 again on every one of the ten returns. `performer-fixes-4` accepted this for 1.25.0 and wrote it into the ledger's hand-back row, where the cure is named as the shared standby module's; the ledger row is accurate |
| N3 | The read-out dropped the imperial weight | **closed** | Rendered text with `::before`/`::after` generated content restored by a tree walk. Owned page, 257: `WEIGHT 52 kg (115 lb)`. Theme's page, 257: `Weight 52 kg (115 lb)`. Identical. Height is `167 cm` on both, still without its imperial half, which is the rule the theme really has. The string survives every width: `52 kg (115 lb)` at 1600, 1440, 968, 807, 600 and 390 with no clipping. Tail contrast from rendered pixels: **6.15 declared / 6.17 pixel** in dark, **6.94 / 6.98** in light, against the fix lane's claimed 6.18 and 6.61 |

### The carried items

| Item | Status | My number |
|---|---|---|
| R3 F1, a hand-back loses the Advanced Rating control | **still closed** | 265 at 1600 dark, no key set. Fresh: 489 elements under `#performer-page`, 290 in the band, `#perf-rating-trigger` 1. Five Edit then Cancel round trips, both ends a real pointer click: **489/290 five times out of five**, `adv=1 asc=1 psrc=2 qg=1 stars=1 tiles=10 tabs=6`, 13 body children, one host, one stage, one band, zero `.detail-header`, zero errors. Five More actions then return round trips: the same 489/290 five times out of five. (The node count is lower than round 4's 629 because the WebGL scene grid is now on by default and the Scenes tab is a canvas.) |
| R3 F2, the details disclosure's hover | **still closed** | `.refract-pr-more` from rendered pixels, 257 at 1600x1400: dark **7.35** pixel ratio, light **11.20** pixel ratio, which are round 4's numbers to two decimals |
| R3 F3, the card flip button's hit band | **closed, but not the way round 4 measured it** | At rest the tab is `opacity: 0` and `transform: translate(100%, -50%)`, so its box sits at `[402.5, 351.4, 27.8, 41.2]` against a card whose `overflow: hidden` box ends at x=403.6: 27 of its 28 px are outside the clip and `elementFromPoint` at its centre returns `DIV.refract-pr-band`. That is `16_playing_card.css:978-1002` doing exactly what its comment says ("it slides out of the edge on hover"). With a real pointer on the **card** at (228, 370): `opacity: 1`, `transform: translate(0, -50%)`, box `[379.9, 351.9, 28.8, 42.6]`, `elementFromPoint` returns `BUTTON.refract-card-flip-btn`, and the hit band is **48 x 48**. A real click then sets `refract-show-back` on the card and paints the back face (`August Ames LEGENDARY 95 RATING ... RATINGS 8 Face 5 Breasts 5 Ass 5 ...`); a second hover-and-click flips it back. So the control is above the floor and works, and round 4's "46 x 46 at rest" cannot be reproduced: at rest there is no hit band at all, by design |
| R1 F12, 0 x 0 focus stops in `GridCard` | **still open, ledger, owned band still the better half** | 257 at 1600: the owned band holds **41** focusables of which **8** are zero-sized (`A`, `A`, `A.scene-count`, `BUTTON.minimal.btn`, `BUTTON.minimal.tag-count`, `BUTTON.minimal.count-icon`, `BUTTON.minimal.count-value`, `BUTTON.minimal.collapse-button`); the theme's `.detail-header` holds **52** of which **28** are. Both numbers are round 4's exactly. Document totals: 386 focusables / 90 zero on the owned page, 397 / 110 on the theme's |
| Ledger, the performer card's dash strip | **still true** | 513 reads `RATING - AGE - O COUNT - SCENES 124` with **3** `.stash-perf-empty` elements, 1358 reads `RATING - AGE 33 O COUNT - SCENES 6` with **2**, 775 draws no strip. All three `.stash-perf-empty` elements compute `opacity: 1` and the ordinary text colours, so the class still matches no rule |
| Ledger, "the owned pages disagree about how a hand-over ends" | **closed for this page** | 257 at 1600 dark: a real click on More actions gives `owned: false`, band 0, one `.refract-pr-return`; a real **Escape** gives `owned: true`, band 414, `#perf-rating-trigger` 1, `.refract-pr-return` 0, no `.detail-header`, zero errors, and the reading is the cold load's to the node |
| R2 N1, the long name at 320 | **still closed, both sweep directions** | 970 launched at 320: name 231 wide, `scrollWidth` 257, truncated, `title="Miss Lith Toilet Clips"`. Resized to 1600 in the same document: 257 wide, not truncated, `title` **null**. Resized back to 320: 231, truncated, `title` back |
| R2 N7, the Stash ID pill's hover | **still closed** | 257 at 1600 dark, real pointer at (1042, 500): fill `rgba(255,255,255,0.05)` to `rgba(255,255,255,0.08)`, rim `0.12` to `0.22`, ink `rgb(192,132,252)` and decoration unchanged |

### The build-log claims the prompt named

| Claim | Source | Status |
|---|---|---|
| Imperial weight restored | `performer-fixes-4` | **verified**, above |
| Escape ends the More actions door | `performer-fixes-4` | **verified**, above |
| Confirmation dialogs open with focus on Cancel, and Tab then Enter sends nothing | `performer-fixes-4` | **verified.** Delete on 257: a real click opens one `.modal.show` reading `Delete August Ames? Delete Cancel`, footer `[btn btn-danger "Delete", btn btn-secondary "Cancel"]`, and `document.activeElement` is `BUTTON.btn.btn-secondary "Cancel"`. Real Tab then Enter: the dialog is **still open**, swallowed operations still 1 (stash-tv only), the route still `/performers/257/scenes`. Real Enter alone: dialog closed, zero mutations, focus back on `BUTTON.btn.refract-pr-delete`. Real Escape: the same |
| The Auto tag dialog | `performer-fixes-4` | **verified.** A real click on Auto tag opens one modal reading `Auto tag content based on file paths. This will attempt to match your content against existing metadata. This process cannot be undone and may produce incorrect matches. Confirm Cancel`, footer `[btn btn-danger "Confirm", btn btn-secondary "Cancel"]`, focus on **Cancel**. Tab then Enter: still open, zero mutations. The button's label carries the ellipsis (`Auto tag…`) |
| The rank pill hidden on the owned band | `polish-4` item 8 | **verified**, above |
| Unset means on | `polish-final` ruling 1 | **verified.** With `pre-clear.js` and no seed, `localStorage.getItem("refract.ownPerformerPage")` reads `null` and the page mounts owned on all six performers. With `pre-own-on.js` (`"1"`, locked on `Storage.prototype`) the reading is identical to unset **to the node**: 1,098 / 414, band `[27, 76.8, 1546, 1002.6]`, 14 tiles, 8 meters, 9 chips, adv 1, psrc 2, 6 tabs, 1 canvas, 13 body children, zero errors. With `pre-own-off.js` (`"0"`) the theme's page comes back: `owned: false`, `.detail-header` present. `pages/src/settings.ts:33` reads `readSetting(OWN_PERFORMER_PAGE_KEY) !== "0"` and `refract.js:5497` reads `refractOwnedSurfaceOn`, so the two halves of the switch agree |
| The settings copy | `polish-final` ruling 2 | **verified.** `/settings?tab=interface` at 1440 dark: the drawer heading is "Pages and lists Refract draws", the intro reads "Refract draws these pages and lists itself instead of restyling Stash's. They are all on. Turn one off and its 1.24 page or list comes back...", **9 of 9** switch rows render checked, **2** are disabled (tag and group), and the drawer's rendered text contains **0** em dashes. The Performer page row reads "Refract draws the performer page instead of restyling Stash's. Stash's own details collapse and blurred background image stop applying here. Edit hands the page over to Stash's own form and takes it back when the form closes. Takes effect the next time you open a performer." See N3 below for what it does not say |

**Tally: of the three round-4 findings, two closed and one accepted with a
ledger row rather than a fix. Of the seven carried items, two closed this
round, four still true or still open exactly as recorded, and one (R3 F3)
closed on a different measurement than the one filed. All eight build-log
claims verified.**

---

## 3. New findings, ranked by how often a user would hit them

### N1. The header photo flip is gone, and the 1.24 page has it on every performer

**Steps.** 1600 x 1000, dark, `/performers/257`, no key set. Hover the
portrait and look at its right edge. Then compare with the same performer at
`refract.ownPerformerPage = "0"`.

**What happened.** Two different flips, and only one of them survives.

| | Theme's page (switch off) | Owned page (default) |
|---|---|---|
| Scaffold | `DIV.refract-pp-stage > DIV.refract-pp-front \| BUTTON.refract-card-flip-btn.refract-pp-flip` | none; the tab is the generic `BUTTON.refract-card-flip-btn` inside Stash's `PerformerCard` |
| Tab at rest | `opacity: 0.85`, box `[385.7, 310.5, 28, 41.5]`, `elementFromPoint` returns the button | `opacity: 0`, translated outside the card's clip, `elementFromPoint` returns the band |
| Tab title | `"Show back photo"` | `"Flip card"` |
| A real click | `.refract-pp-stage` gains `is-back`, a `DIV.refract-pp-backimg` appears at **357 x 536** carrying `url("http://localhost:9998/scene/61939/screenshot?t=1781947884")`, and the title becomes `"Show front photo"` | the card gains `refract-show-back` and paints the ratings face (`RATINGS 8 Face 5 Breasts 5 Ass 5 Body Overall 5 Genitals 4 ...`) |
| A second click | back to the front photo | back to the front of the card |

So on the 1.24 page the portrait turns over onto a second **picture**; on the
owned page the card turns over onto a **stat sheet**, and there is no route to
the second picture at all. `.refract-pp-stage` does not exist anywhere in the
owned page's DOM, because `refract.js:8437` builds that scaffold into
`.detail-header-image.refract-ph-card`, which is the patched band's markup and
is what the owned page replaced.

The fallback matters here: `findPerformers` with
`custom_fields: {field: "refract_back", modifier: NOT_NULL}` answers **count
0** on this library, so no performer has a dedicated back image, and the theme
still paints a real 357 x 536 image on every one of them through Refract's
global rule. This is not a feature that only fires for a configured few.

The action bar keeps performerSource's `Back image… default` button (accessible
description "No dedicated back; the card uses Refract's global rule") and
Stash's edit form keeps `Set image (back)…`, so a user can still *set* a back
image on the owned page. They cannot look at it.

**What should happen.** Either the owned band builds the same photo stage, or
the ruling is that the card back replaces it and the settings row says so.
`PERFORMER_ROUTE_MAP.md:263` promised the first ("flip tab
(`.refract-card-flip-btn`), back face = **photo** (slice 2)") and
`:522-523` made it the condition on this very default: "default flips only
after a release with zero reports and after slice 2 (the flip) lands, because a
default that loses the flip tab would violate P6". The tab landed. The photo
did not, and nothing recorded the difference.

**Frequency.** Every performer page load, for every user who used the back
photo, with no interaction beyond a hover. It is silent: nothing on the page
says a control has moved or gone.

**Rule.** P6 ("Moving a control behind a disclosure is a legitimate design
decision. Losing it is not"), the route map's own rollout gate, and the review
template's rule that every difference from the theme's version is a documented
decision in the build log or a finding. No build log records it.

**Fix.** Design ruling first (is the card back the intended replacement?), then
build, plus one sentence of help text either way.

---

### N2. Clicking the performer's photo no longer opens the lightbox, and the comment that excuses it points at a blurred backdrop

**Steps.** 1600 x 1000, dark, `/performers/257`, no key set. Click the
portrait. Then do the same with the switch off.

**What happened.** Real pointer clicks, counting `.Lightbox` nodes:

| | Theme's page | Owned page |
|---|---|---|
| What the picture is | `BUTTON.btn.btn-link`, **352.6 x 529** | `A href="/performers/257"` inside `PerformerCard` |
| After a real click | **16 `.Lightbox` nodes**, the image `http://localhost:9998/performer/257/image?t=1786727552` | **0 lightboxes**, route unchanged at `/performers/257/scenes`, nothing happened |

performerSource reports the master image as **3598 x 3328**, so the picture
being opened at full size is a real difference, not a marginally bigger
thumbnail.

`PageCard.tsx` records the cost and then names a cure that is not there:

> on the performer page the card is a self-link, and clicking the portrait no
> longer opens Stash's lightbox. **The band offers the picture another way
> instead.**

It does not. `grep` finds exactly one consumer of `--refract-pr-shot`:
`pages/src/styles/pages.css:71`, `background-image: var(--refract-pr-shot,
none)`, which is the band's blurred backdrop. There is no `.refract-pr-shot`
element in the rendered page, and no control anywhere on the band opens the
image. `docs/briefs/owned-pages/BUILD_LOG.md` open item 3 states the loss
correctly ("Reachability is not lost (the picture is the card), but the
lightbox is"); it was filed when the switch was off by default and was never
closed before it became the default.

**What should happen.** P6 again. The cheapest honest answers are to make the
portrait open the lightbox (the card's own link is what steals the click), or
to put the opener on the band as a named control, or to rule that the lightbox
is gone and say so in the help.

**Frequency.** Every load, for anyone who clicks a performer's photo to see it
larger. The click is not inert in a way that reads as broken, which makes it
worse: it navigates to the page you are already on, so the page appears to
flicker and do nothing.

**Rule.** P6, 10.3's "Nothing Stash could do before has become impossible", and
6.21 for the comment, which asserts a cure that does not exist.

**Fix.** Build, or a ruling plus copy.

---

### N3. The switch's help text names two losses and not the two above

**Steps.** `/settings?tab=interface` at 1440, open "Pages and lists Refract
draws", read the Performer page row.

**What happened.** The row reads, in full:

> Refract draws the performer page instead of restyling Stash's. Stash's own
> details collapse and blurred background image stop applying here. Edit hands
> the page over to Stash's own form and takes it back when the form closes.
> Takes effect the next time you open a performer.

Both sentences of loss are true and both are about Stash's features. Neither of
the two things this switch actually takes away from a **Refract** user is
named: the back photo (N1) and the lightbox (N2). Every other row in the drawer
that has a gap names it: the scene row names Merge on 0.31, the two grid rows
name the Classic card and light mode, the tag and group rows name the missing
override point. This one is the row whose gaps are largest and whose help is
quietest.

**What should happen.** One sentence, in the same voice as the rows beside it,
saying where the picture went. Under P8 the theme's job here is to give the
user the means to know what a switch does; a row that lists the smaller losses
and omits the larger ones reads as a complete list and is not one.

**Frequency.** Every reader of the settings panel, which after the default flip
is everyone who wonders what changed.

**Rule.** 6.21 and P8. The row's own siblings set the standard.

**Fix.** Copy, contingent on how N1 and N2 are ruled.

---

### N4. The card and the star row disagree about the rating, one screen apart

**Steps.** 1600 x 1000, dark, `/performers/257`. Read the number on the card,
then the number beside the stars, about 1,100 px to the right.

**What happened.** Rendered text:

| | Owned page | Theme's page |
|---|---|---|
| Card stat strip | `RATING **4.75** AGE 23 O COUNT 6 SCENES 262` | `RATING **4.8** AGE 32 O COUNT 6 SCENES 262` |
| `.rating-stars` | `4.8` (button `title="4.8"`) | `4.8` |

On the theme's page the two agree. On the owned page they do not, because the
card is Stash's `PerformerCard` carrying the theme's **grid-card** strip, and
`refract.js:12689` computes `Math.round((ratingNum / 2) * 100) / 100` for it,
which gives 4.75 where Stash's own star row rounds to one decimal. The theme's
header-card strip is built by a different path (`refract.js:1196` region) and
gives 4.8.

This is the theme's own library-wide card code rather than anything `pages/`
wrote, which is why it belongs in the ledger more than in a fix for this lane.
It becomes visible here because the owned page is the first surface where the
grid strip and Stash's star row sit in the same viewport.

Worth recording beside it, because it runs the other way: **the owned page's
age is right and the theme's is wrong**. 257 is deceased, and the owned card
reads `AGE 23` while the theme's reads `AGE 32`, a number computed to today
from a birthdate for someone who died in 2017. The owned page's read-out is
also explicit, `AGE AT DEATH 23 (1994-08-23)` and `DIED 2017-12-05`.

**Frequency.** Every rated performer on an instance using the star rating
system, every load.

**Rule.** P3 and 6.20: two renderings of one datum, eight pixels of star apart
from each other, where the 1.24 page had one.

**Fix.** Build, one rounding, in `refract.js`'s card strip; or a ledger row if
the two-decimal grid strip is deliberate.

---

### N5. A confirmation dialog is not focus-trapped: one Tab puts the keyboard in the page behind it

**Steps.** 1600 x 1000, dark, `/performers/257`. Click Delete. Press Tab.

**What happened.** Focus opens correctly on Cancel
(`BUTTON.btn.btn-secondary "Cancel"`), which is `useCancelFocus` doing its job.
After one real Tab, `document.activeElement` is **`BODY`** while
`.modal.show` is still 1. The same on the Auto tag dialog. The destructive
button is before Cancel in the footer's DOM order, so it is reachable only by
Shift+Tab, and a forward Tab leaves the dialog entirely.

`performer-fixes-4` names this and calls it "stricter than the behaviour asked
for rather than looser, because the destructive button is off the Enter path
entirely", which is true and is the right safety trade. What it does not say is
that the consequence is a modal with no focus trap: the keyboard lands on the
page underneath while the dialog still covers it, and nothing announces that.
Stash's own dialog keeps the first Tab inside the modal (that is exactly why
Tab-then-Enter deleted on the base build), so this is a difference introduced
by the cure, not inherited.

**What should happen.** Keep the focus on Cancel and keep it inside: either let
react-bootstrap's `enforceFocus` do its work (the hook's retry loop may be
what is losing it), or wrap the footer so Tab cycles between the two buttons.
Enter and Escape both closing safely, as they do now, is the right end state.

**Frequency.** Every keyboard user who opens Delete or Auto tag and presses
Tab. Rare in absolute terms and harmless in outcome, which is why it is last.

**Rule.** P6 and 10.3's focus line.

**Fix.** Build, in `pages/src/confirmFocus.ts`, and it is shared with whichever
other owned pages take that file.

---

### Residual beside R4 N1, not ranked

On the ranked performers the rank is still drawn twice: `RANKING 15 of 492` in
the standing row and `15` on the page card's compact badge at
`[364.7, 559.9, 30, 11.5]`. Round 4 named this inside N1 and the fix that
shipped hid the band's pill rather than the card's badge, which is the right
half to have fixed: the card badge is the card recipe's and appears on every
performer card in the library, so hiding it here would make this card differ
from every other one. Recording it so the next round does not re-open N1 over
it.

---

## 4. What passed

Do not re-verify these.

**The stranger's first load.** `/performers/257`, 1600 dark, `pre-clear.js` and
no seed: `localStorage.getItem("refract.ownPerformerPage")` is `null` and the
page mounts owned, with `body.refract-owned-performer`, one
`.refract-pr-host`, one `.refract-pr-stage`, one `.refract-pr-band`, zero
`.detail-header`, Ascension's badge present, both `.psrc-btn`s present, and
`#perf-rating-trigger` present at `[1520.5, 220.6, 36, 24]`. The Advanced
Rating trigger's internals are byte-identical between the owned and the theme's
page (`SPAN.adv-rating-btn-star` at `font-size: 0`, `SPAN.adv-rating-btn-plus`
at `display: none`), so the plugin is untouched rather than merely present.

**Five cold loads**, 257 at 1600 dark, no key: identical to the node five times
out of five. 1,098 elements under `#performer-page`, 414 in the band, band
`[27, 76.8, 1546, 1002.6]`, 14 tiles, 8 meters, 9 tag chips, 3 alias chips, 1
Stash ID pill, 1 extension island, 1 Advanced Rating trigger, 2 psrc buttons, 6
tabs, 1 card, 1 canvas, 40 scene cards, 13 body children, 11 captured log
lines, `swallowed: 1`, zero errors, zero horizontal overflow.

**Five route round trips.** A real click on the navbar's `/performers` link,
then `history.back()`, five times. The list route in between holds **0** bands,
**0** stages and **0** hosts; every return reads 1,098 / 414 with
`adv=1 asc=1 psrc=2 qg=1 tiles=14 tabs=6`, 13 body children, zero errors.

**Twelve resize sweeps, seventy-two measured steps.** 257, 265, 513, 775, 970
and 1358, each swept 1600 to 390 and 390 to 1600 through 1440, 968, 807 and
600, measured at every step rather than only at the end. **Zero errors and zero
horizontal overflow at every one of the 72 steps**, and 14/10/1/0/1/11 tiles, 6
tabs and the Advanced Rating trigger present at every step of every sweep. Both
directions land on the same numbers at 1600 (257 1002.6 / 1002.6, 265 600.8 /
601.3, 513 574.6 / 574.6, 775 396.1 / 396.1, 970 574.6 / 574.6, 1358 574.6 /
574.6). Band heights at 390: 2192.4, 1545.6, 797.8, 809.8, 1119.2, 1206.9.

**Tabs.** Scenes to Galleries to Images to Groups to Appears With to Edit Tags
and back to Scenes, each a real click on a link scrolled into view: the URL is
correct at every step, `owned: true` at every step, the band and Stash's
toolbar present at every step, the Advanced Rating trigger present at every
step, zero errors. The Edit Tags tab is `PerformerTagsOverhaul`'s and leaves
its panel behind (`#performer-page` goes to 10,265 and then 10,705), which is
round 4's environment note holding.

**The keyboard, with real keys, on the user's own Stash.** 257 with no key
set: `r` `3` fires exactly one `PerformerUpdate {"id":"257","rating100":60}`;
`f` fires exactly one `{"id":"257","favorite":false}`; `e` hands over to
`.detail-header.edit` with 46 inputs and fires nothing. Every one is a single
mutation and every one was refused by the guard.

**Focus.** After a real Tab, `.focus()` on each control matches
`:focus-visible` and computes `outline: 2px solid rgb(192,132,252)` at
`outline-offset: 2px` on all thirteen: Edit, Auto tag, More actions, Delete,
the More disclosure, the Stash ID pill, the favourite, the card flip tab, a tab
link, the Advanced Rating trigger, a psrc button, a social-link dropdown toggle
and a tag chip. Three also carry the house accent ring
(`rgba(168,85,247,0.15) 0 0 0 2px`) and the tab link a 14px glow.

**Contrast, from rendered pixels**, 257 at 1600x1400, ground sampled as the
modal pixel of each element's own box inset 1px. Worst in dark is the standing
label at **4.97** pixel / 5.23 declared; worst in light is the standing label
at **5.85** pixel. Every one of the eighteen elements measured clears 4.5:1 in
both modes.

| element | size / weight | dark | light |
|---|---|---|---|
| name | 28 / 600 | 12.96 | 14.40 |
| standing label | 10.08 / 600 | **4.97** | **5.85** |
| standing value | 21 / 600 | 11.29 | 12.79 |
| standing tail | 14 / 400 | 5.79 | 6.58 |
| alias chip | 11.2 / 500 | 9.41 | 6.69 |
| tile label | 10.08 / 600 | 6.26 | 6.58 |
| tile value | 14 / 400 | 14.30 | 14.00 |
| tile tail (imperial weight) | 14 / 400 | 6.17 | 6.98 |
| meter label | 10.08 / 600 | 6.11 | 6.41 |
| meter value | 11.2 / 600 | 7.13 | 10.25 |
| details body | 14 / 400 | 16.25 | 15.43 |
| More | 12.25 / 600 | 7.35 | 11.20 |
| Stash ID pill | 11.2 / 500 | 5.95 | 9.50 |
| tag chip | 11.2 / 500 | 14.33 | 13.43 |
| Edit | 12.25 / 600 | 6.02 | 10.76 |
| Delete | 12.25 / 600 | 8.12 | 9.21 |
| Auto tag | 12.25 / 600 | 15.84 | 15.86 |
| active tab | 11.2 / 600 | 15.27 | 14.88 |

(Read the pixel column. `pngsample.js`'s declared-ink arithmetic parses
`color(srgb ...)` as three integers and returns a black ink for the light
accent, which is why some declared ratios in light read above 18.)

**Degrading in tiers**, 257 at 1600, measured under `#performer-page`:

| condition | animations | backdrop-filter expressions | `.refract-pr-blur` |
|---|---|---|---|
| dark, plain | 29 | 66 | `blur(52px) saturate(1.18)`, opacity 1 |
| `prefers-reduced-motion: reduce` | **0** | 66 | unchanged |
| `prefers-reduced-transparency: reduce` | 29 | 66 | **`none`, opacity 0.35, transform `none`** |
| lite | **0** | **2** | **off** |
| both media features together | **0** | 66 | **off** |

Five conditions, five defined answers, and the two media features do not
interact.

**Light mode, genuinely on** through `entity/pre-light.js`: 257 owned with
4,028 elements under `#performer-page` (higher than dark because the scene grid
hands back in light, which `polish-final` documents), 414 in the band, the same
band box, 14 tiles, 8 meters, 9 chips, 3 aliases, the Stash ID pill, the
extension island, the Advanced Rating trigger, 2 psrc buttons, 6 tabs, `WEIGHT
52 kg (115 lb)`, zero errors, zero overflow. 513 in light hides the rank badge
exactly as in dark.

**The 44px floor at 390**, from `getBoundingClientRect` on the controls the
page draws: `.refract-pr-edit` 44.2 x 44, `.refract-pr-delete` 58.5 x 44,
`.refract-pr-favourite` 44 x 44, `.refract-pr-more` 44 x 44,
`#perf-rating-trigger` 44 x 44, the three social-link dropdown toggles 44 x 44
each (26.6 x 26.6 at 1600, which is the theme's own number at that width), the
action-row secondaries 78.7 x 44, `.psrc-btn` 165.1 x 44, and the alias
disclosure on 1358 **73 x 44** closed and 77 x 44 open. Nothing the page draws
is under the floor on the short axis at 390.

**The disclosures.** 257's details: clamp 6, height 126, `scrollHeight` 945 at
rest with `More` / `aria-expanded="false"`; a real click gives clamp `none`,
height 945, `Less`, `aria-expanded="true"`; a re-scroll and a second real click
gives clamp 6, height 126, `More`, `false`. 1358's aliases at 390: 12 chips,
list 24.5 tall, `Show all 12` / `false`; open gives list 142.4 and `Show fewer`
/ `true`; shut returns to 24.5.

**Inventory against the theme's page on 257**, rendered text with generated
content restored, field by field: gender, age (as `AGE AT DEATH 23
(1994-08-23)` where the theme says `Age 23 (1994-08-23)`), death date (as
`DIED`), country with its flag, ethnicity, hair colour, eye colour, height,
weight with its imperial half, measurements, breast type (relabelled from
Stash's "Fake Tits"), tattoos, piercings, Stash IDs as one pill linking to the
StashDB performer, details with a working disclosure, the seventeen tags as
eight criterion meters and nine chips, career length as the standing row's
`ACTIVE 2013 to 2017`, and Ascension's Match History and Past Matchups inside
`.refract-pr-extension`. Stash's O counter is present as a read-out on the
card, which `PERFORMER_ROUTE_MAP.md:145` records is correct: Stash's own
`OCounterButton` on this page is read-only (`o_counter` is a resolver over
scenes and is never mutated at performer level), so nothing is lost. Stash's
`Custom Fields` collapse button is present on both pages at 0 x 0. Merge,
Submit to Stash-Box and Set image are behind More actions, which the build log
records.

**The sparse case.** 775: band `[27, 76.8, 1546, 396.1]` at 1600 and 809.8 at
390, 269 elements, 0 tiles, no read-out plate, no strip, no tags, and one line
that reads "No details recorded yet. Edit adds them, and Auto tag looks for
scenes that match this name." Sentence case, no jargon, no em dash, and it
tells the reader what to do, which is 6.22.

**Voice.** The band's rendered text on 257 and 775 contains **zero** em dashes
and zero emoji of Refract's own (the heart and star glyphs are Advanced
Rating's). The settings drawer contains zero em dashes.

**Two switches at once.** This is now the default state rather than a special
case: every measurement above ran with the WebGL scene grid also on, and the
Scenes tab renders one canvas over 40 DOM card hosts with the band intact and
zero errors.

**Accessible names**, from Chrome's tree. The page names its own controls:
"Edit", "Auto tag…", "More actions", "Delete", "More", "Flip card", "Remove
from favourites", "stashdb.org" (UUID as the description), "Better image…
3598x3328" and "Back image… default" with their own descriptions. The unnamed
stops are Stash's and the plugins': three `ExternalLinkButtons` toggles
announce as `button` with an empty name, and the five rating stars all announce
"4.8". Both are already in the ledger from the studio page.

---

## 5. Environment, not findings

- **The Advanced Rating trigger's accessible description carries an em dash**:
  "Open Performer Ratings", an em dash, then "all criteria rated". The plugin's string, not
  Refract's, and round 4 recorded it.
- **stash-tv's `ConfigurePlugin`** is the `swallowed: 1` on every run, and the
  one `console.error` per load is Apollo complaining the guard swallowed it.
- **The sixth tab is `PerformerTagsOverhaul`'s** and leaves its panel behind, on
  the theme's page as well as this one.
- **`PROBE_KEYS` does not advance focus past one stop in this rig.** One, two
  and three Tabs all leave `document.activeElement` on the same navbar link, so
  tab *order* through the band could not be walked. The tally of focusables and
  their sizes (section 2) is what stands instead.

---

## 6. For the ledger

- **A new row: the owned performer page trades the header photo flip for the
  card back, and nothing records the trade.** N1. The cure, if the ruling is to
  keep both, is that `refract.js:8437`'s photo stage is bound to
  `.refract-ph-card` and needs a home in `pages/`; the other four owned pages
  will meet the same question wherever the theme injects a control into the
  markup they replaced. This is the same shape as round 4's N1 (a theme feature
  scoped to the patched band that never followed the owned one) and it is the
  second instance, so the row should be about the class of bug, not the
  instance.
- **The lightbox row.** N2. `BUILD_LOG.md` open item 3 should move to the
  ledger now that the switch is the default, and `PageCard.tsx`'s "The band
  offers the picture another way instead" should be corrected or made true.
- **The grid card's rating strip rounds to two decimals and the header card's
  to one.** N4. Library-wide theme code; the owned page is where the two meet.
- **`useCancelFocus` leaves the modal untrapped.** N5, and it is written to be
  copied by four more pages.
- **The `stash-perf-empty` row and the dash-strip row are still both true**
  and still one question: 513 draws three, 1358 two, and no rule in `css/`
  matches the class.
- **The hand-back rows are accurate as written.** N2 of round 4 is where the
  ledger says it is, and the Escape row is now correct for all five pages.

---

## 7. What I could not exercise, and why

- **Tab order through the band.** `PROBE_KEYS=Tab` does not advance focus past
  the first stop in this rig (section 5), so the order was inferred from DOM
  order and the count of zero-sized stops rather than walked.
- **A performer with a dedicated back photo.**
  `custom_fields: {field: "refract_back", modifier: NOT_NULL}` returns count 0
  on this library, so N1's flip was measured only through Refract's global
  fallback. That fallback paints a real image on every performer, so the
  finding does not depend on the dedicated path.
- **A real save, delete, merge, auto tag or Stash-Box submission.** The guard
  refuses every mutation, so those were confirmed to open and to fire exactly
  one swallowed operation or none, never to complete.
- **The expired rating window** (`r`, a pause, then a digit). `PROBE_KEYS`
  presses 250 ms apart, inside the window, and the shared probe cannot hold a
  gap.
- **Rating systems other than stars.** This Stash is on stars, so the decimal
  path through `useRatingKeybinds` was not reached. N4 is stars-only for the
  same reason.
- **`history.back()` from a tab route**, which invalidates the CDP execution
  context in this rig. Back from a route the user pushed was exercised five
  times and is correct.
- **Male-only read-outs.** The library holds no male performers by policy.
- **Seven of the eight accents.** The instance is on purple; light mode was
  measured genuinely on, in purple.
- **A Stash without the plugins.** Every measurement is against the user's live
  set. N1's cure costs a Stash without plugins nothing; N2, N3, N4 and N5 are
  not plugin-conditional at all.
- **A real touch device.** Every 44px number is geometry.
- **The card's flip animation frame by frame.** The click lands, the back face
  exists afterwards and the second click returns it; the two-phase rotation is
  the card recipe's rather than this page's.
