# Owned performer page: the inventory lane

The lane that answers `docs/briefs/review5-performer/REVIEW.md` N1 (the header
photo flip), N2 (the lightbox) and N5 (the confirmation dialog's focus trap),
writes the ledger row for N4 (the card's two-decimal rating), records N1 and N2
in the route map's inventory, and takes one item relayed from
`docs/briefs/review5-studio/REVIEW.md` N1 (the Stash ID pill).

N1 and N2 are the two things the 1.24 page offers that the owned page did not,
and the switch is on by default in the 1.25.0 candidate, so both had to be
built rather than ruled away.

Worktree `Projects\stash-refract-perfinv`, branch `performer-inventory`, off
`entity-pages` at `8a77cd9`. Bundle `pages/` only. Nothing here touches
`entity-pages`, `main`, `css/`, `refract.js` or
`C:\Users\ethork\.stash\plugins\refract\`.

---

## The rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 on :9999, read through the auth proxy on :9998, the user's REAL database |
| Probe port | 9250, own copies of `probe.js` and `stamped.sh` with 9223 changed to 9250 and nothing else, plus a copy of `tools/measure/entity/` so `stamped.sh` finds `pre-light.js` |
| `PROBE_LANE` | `performer-inventory` |
| Theme build fingerprint | `17f0074e7687` on every run in this log, so `refract.js` and `css/*` never changed under a measurement |
| Prescripts | `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, then `pre-solo`; a seed only where a run needed one (`pre-own-off` for the 1.24 comparison). The switch defaults on, so the primary runs carry no seed, which is the stranger's first load |
| Dev plugins | `refract-zz-perfinv-dev` (JS) and `aa-perfinv-css-dev` (CSS), both removed at the end of the lane |
| Theme deploy dir | never written |

**Two dev plugins, because this lane changes both halves of the bundle.** The
theme already ships `pages/dist/*`, and the deployed copies hashed
`b2fc81087022` and `0bdb1f70b8e5` with carriage returns stripped, which is byte
for byte what this branch's base committed. So the JS dev plugin's id sorts
AFTER `refract` (Stash serves plugin scripts in descending id order, so
`refract-zz-perfinv-dev` loads first and its `patch.instead` is `fns[0]`, which
wins a first-registered-wins chain) and the CSS dev plugin's id sorts BEFORE it
(`aa-perfinv-css-dev` loads last and wins ties against the theme's older copy of
this sheet). Every rule this lane adds is a NEW selector, so a tie-win serves it
correctly; nothing here deletes a declaration, which is the one thing a CSS dev
plugin cannot show.

`pre-solo.js`, copied from the performer-fixes lanes with its globals renamed
without a word boundary, drops every `PerformerPage` registration after the
first so `next` is Stash's own component rather than the theme's older copy of
this bundle. **Every run in this log reported `dropped: 1`.**

**Five other lanes' dev plugins appeared mid-lane**
(`refract-zzz-fship-dev`, `refract-zzzz-egship-dev`, `refract-zzzzz-gridship-dev`,
`refract-zzzzzz-sgship-dev`, `refract-zzzzzzz-sship-dev`, `aa-egship-css-dev`).
All five JS ones sort after this lane's and so load before it, but none
registers `PerformerPage`: `dropped` stayed 1 and every number below is this
bundle's. `aa-egship-css-dev` sorts BEFORE `aa-perfinv-css-dev` and so loads
after it, which would matter if the two sheets named the same selector; they do
not (it is the entity-grids bundle).

**Real input.** Every click is a real `Input.dispatchMouseEvent` press and
release through the shared probe's `PROBE_ACTIONS` `click` or `clickSel` step,
every hover is a `move` step or `PROBE_HOVER`, every keypress is `PROBE_KEYS`,
every resize is `PROBE_RESIZE` or a `resize` step. No private probe step was
written.

**Nothing was written.** Every run carried `pre-guard.js`. The only swallowed
operation on runs that touched no destructive control is stash-tv's
`ConfigurePlugin`, which the ledger already records. Two runs deliberately
drove Delete to its end through the keyboard and the guard refused
`PerformerDestroy {"id":"257"}`; `findPerformer(id:257)` still reads
`August Ames` with `updated_at 2026-08-14T18:12:32+01:00`. After the whole
matrix, `{ configuration { ui } }` on :9998 holds no `own*` or `webgl*` key.

**One instrument gave a false absence, recorded because it cost two wrong
conclusions.** The style-sheet rule walk (`el.matches(r.selectorText)` over
`document.styleSheets`) reported `hits: []` for `box-shadow` on an element whose
computed `box-shadow` was plainly coming from one of this bundle's own rules, and
reported the same emptiness for `transform` on the turning element. 19 sheets and
9,405 rules were walked, which is within the calibration 10.1 gives, so the scan
was alive and the absence was still wrong. Every claim below is from
`getComputedStyle` and from rendered pixels instead, which is what 10.3 asks for
anyway ("the computed style matches the intent").

A second measurement trap, paid for once: a focus ring read in the same
evaluate that called `focus()` comes back as `rgba(0,0,0,0) 0 0 0 0 inset,
rgba(0,0,0,0) 0 0 0 0 inset`, because the theme's `.btn` transitions
`box-shadow` and that is Chrome's representation of a two-layer inset shadow
interpolating from `none`. It reads exactly like a rule that did not apply.
Sample after a settle.

---

## N1. The header photo flip

**Commit `b1056f9`** (with N2). `pages/src/performer/PageCard.tsx`,
`pages/src/performer/backPhoto.ts` (new), `pages/src/performer/icons.tsx`,
`pages/src/styles/pages.css`, `pages/src/styles/responsive.css`.

### What was wrong

Two different flips, and only one of them survived. On the 1.24 page the
portrait turns over onto a second PICTURE; on the owned page the card turns over
onto its dossier, and there was no route to the second picture at all. The
1.24 page's scaffold, `.refract-pp-stage` over Stash's `<img>` inside
`.detail-header-image`, is the patched band's markup, and the owned page
replaced that markup with Stash's own `PerformerCard`.

Measured side by side on 257 at 1600 dark, real clicks:

| | 1.24 page (`refract.ownPerformerPage = "0"`) | owned page, before |
|---|---|---|
| tab | `BUTTON.refract-card-flip-btn.refract-pp-flip`, `[385, 312.3, 27.8, 41.2]`, opacity **0.85**, `title "Show back photo"`, `elementsFromPoint` returns the button | `BUTTON.refract-card-flip-btn`, `[401.9, 352.4, 27.7, 41]`, opacity **0**, translated out of the card's clip, `title "Flip card"`, `elementsFromPoint` returns the band |
| a real click | `.refract-pp-stage` gains `is-back`, `DIV.refract-pp-backimg` appears at **357.6 x 536.4** carrying `url("http://127.0.0.1:9998/scene/61939/screenshot?t=1781947884")` at `50% 22%`, title becomes `"Show front photo"` | the card gains `refract-show-back` and paints the ratings face |
| a second click | back to the front photo, title back | back to the front of the card |

### The design question, and the ruling it needed

The page now has TWO other sides for one picture, and the 1.24 page's tab and
the card's own tab want the same 27 x 40 patch of the right edge at mid-height.
Putting the photo tab there unchanged would have buried the dossier tab under
it, which trades one P6 failure for another.

So the edge carries a RAIL of two: the photo tab where the 1.24 page puts it,
always visible; the card's dossier tab 44px below it, still revealed on hover,
still the same control with the same face. Moving the card's tab is the only
thing this page changes about it, it is done from this bundle's own sheet scoped
to `#performer-page .refract-pr-card.has-photo-flip`, and `css/` is untouched.
On a performer with no picture the photo tab is not drawn and the class is not
set, so the dossier tab stays at mid-height (measured on 775: `dMidY` 0.0).

The glyph is the one deliberate divergence from "exactly as the 1.24 page has
it". Two tabs 44px apart carrying the identical pennant icon would say nothing
about which turns what, so the photo tab takes the same icon COMPOSITION with
picture frames in place of the pennants: one face solid, the other outlined at
0.6, an axis down the middle, `currentColor` throughout. Same family, different
noun. Everything the ruling enumerated is matched exactly: the position, the
27 x 40 plate, the 44 x 44 target, the 0.85, the accessible name.

### What was built

The picture turns by handing Stash's `PerformerCard` a performer whose
`image_path` is the back photo. `PerformerCard` reads that field in exactly one
place on v0.31.1 (`PerformerCard.Image`), so the back photo lands in the card's
own frame at the card's own crop with everything else on the card untouched, and
there is no second implementation of a picture to keep in step.

Both new controls are portaled INTO Stash's card element rather than placed in
the slot beside it. The card is scaled at rest and tilted under the pointer (the
theme's card physics): measured, 348.9 x 522.3 in a 340 x 509 slot at rest and
362.5 x 542.7 with a real pointer on it. Anything positioned in the slot drifts
out of register with the picture the moment the pointer arrives. Appending to
that element is the established pattern rather than a new risk: refract.js
already appends the dossier, the flip tab, the name banner, the tier label, the
tilt glare and the heart layer to it.

The source rule is refract.js's own, in refract.js's order, because the page and
the grid must agree about which picture the back is:

1. `custom_fields.refract_back`, which arrives in the props Stash already
   fetched, so the override case costs no request;
2. the library preference `refract.cbSrc` (refract.js's own key), for the
   top-rated scene (the default), the top-rated photo, or the portrait;
3. the portrait, for anyone who asked for a scene and has none.

One query, for case 2 only, armed by a pointer entering the tab or the tab
taking focus rather than by mounting, which is refract.js's own reasoning for
building a card's back on hover. The picture is fetched before the turn starts
with the same 5s ceiling, so the back never lands blank.

The turn is refract.js's two-phase curve applied to `.thumbnail-section` rather
than to the whole card, so the name banner, the tier label and the chin stay put
the way the 1.24 stage leaves them: `transform 0.24s ease-in` to
`rotateY(-90deg)`, swap at the hidden edge, teleport to `rotateY(90deg)` with
transitions off, `0.24s ease-out` home, 235 then 250 ms.

### Before and after, measured

257 at 1600 dark unless stated. `dRight` and `dMidY` are the tab's own edge and
centre against the PICTURE's, which is the comparison that survives the card's
resting scale changing with the tier frame.

| | 1.24 page | owned, before | owned, after |
|---|---|---|---|
| a tab at rest on the picture's right edge | yes, opacity 0.85 | yes, opacity **0** | yes, opacity **0.85** |
| its box | `[385, 312.3, 27.8, 41.2]` | `[401.9, 352.4, 27.7, 41]` | `[374.7, 351.5, 27.8, 41.2]` |
| flush with the picture's right edge | -0.1 | +27.7 (outside the clip) | **+0.1** |
| centred on the picture's mid-height | +0.05 | +0.0 | **-0.05** |
| the 44px target | `::after` 44 x 44 | 44 x 44 | **44 x 44** |
| accessible name | `Show back photo` | `Flip card` | **`Show back photo`** |
| `elementsFromPoint` at its centre | the button | the band | **the button** |
| a real click paints | `scene/61939/screenshot?t=1781947884` at 357.6 x 536.4 | the dossier | **`scene/61939/screenshot?t=1781947884`** in the card's frame |
| the title after it | `Show front photo` | n/a | **`Show front photo`** |
| a second click | the portrait, title back | n/a | **the portrait, title back** |
| the dossier still reachable | n/a | yes (same tab) | **yes, 45.5px below the photo tab, hover-revealed, `title "Flip card"`** |

The turn, sampled every 30 ms with real clicks (computed `transform` on
`.thumbnail-section`): `refract-pr-card is-turn-out` with the matrix collapsing
`matrix3d(0.999982 ...)` to `matrix3d(0.614916 ...)`, then
`refract-pr-card is-turn-in is-back` from `matrix3d(0 ...)` back to
`matrix3d(1 ...)`. Two phases, both faces at rest, nothing mirrored.
`is-turn-mid` never appears in a sample, which is by design: it is committed and
read back inside one layout effect and never painted.

`PROBE_MEDIA="prefers-reduced-motion:reduce"`, same real click, sampled every
40 ms: `matchMedia` true, the class goes straight from `refract-pr-card` to
`refract-pr-card is-back`, `transform` is `none` in every one of 22 samples, and
no `is-turn-*` class ever appears. The snap.

`Enter` and `Space`, real keys on the focused tab: both flip. The tab's focus
ring is `rgba(168, 85, 247, 0.45) 0 0 0 2px` with the border at
`rgba(168, 85, 247, 0.28)`, which is 6.6's pair.

**The override branch.** `findPerformers` with
`custom_fields: {field: "refract_back", modifier: NOT_NULL}` answers **count 0**
on this library, exactly as the review found, so the override cannot be
exercised against a real entity without writing to the database. It was
exercised with a READ-SIDE fixture instead (`pre-backfixture.js` rewrites the
`FindPerformer` response on its way into Apollo and sends nothing to the
server): with `refract_back` set to `{"path":"/performer/1732/image"}` the flip
paints `/performer/1732/image` at natural 1404 x 1600, with no query issued, and
the second click returns to the portrait. The global rule is what every real
performer here gets, and that is the path measured everywhere else in this log.

### Widths, modes and the sparse case

Three performers, two widths, both modes, cold loads, no seed. `dRight` and
`dMidY` are the tab against the picture.

| entity | width | mode | tab box | dRight | dMidY | dossier dMidY | lightbox covers picture | errors | overflow | nodes |
|---|---|---|---|---|---|---|---|---|---|---|
| 257 | 1440 | dark | `[375.4, 350.1, 27.9, 41.4]` | 0.0 | 0.1 | +45.6 | yes | 0 | 0 | 1493 |
| 257 | 1440 | light | `[375.3, 350.1, 27.9, 41.4]` | 0.0 | 0.0 | +45.5 | yes | 0 | 0 | 4423 |
| 257 | 390 | dark | `[269.1, 153.2, 27.8, 41.2]` | 0.0 | -0.1 | +45.2 | yes | 0 | 0 | 1352 |
| 257 | 390 | light | `[269.4, 151.9, 27.9, 41.4]` | 0.0 | -0.1 | +45.4 | yes | 0 | 0 | 4423 |
| 265 | 1440 | dark | `[370.5, 357.3, 27, 40]` | 0.0 | 0.0 | +44.0 | yes | 0 | 0 | 885 |
| 265 | 1440 | light | `[370.5, 357.3, 27, 40]` | 0.0 | 0.0 | +44.0 | yes | 0 | 0 | 1025 |
| 265 | 390 | dark | `[267, 159, 27, 40]` | 0.0 | 0.0 | +44.0 | yes | 0 | 0 | 885 |
| 265 | 390 | light | `[267, 159, 27, 40]` | 0.0 | 0.0 | +44.0 | yes | 0 | 0 | 1025 |
| 775 | 1440 | dark | **none** | | | **0.0** | **none** | 0 | 0 | 655 |
| 775 | 1440 | light | **none** | | | **0.0** | **none** | 0 | 0 | 655 |
| 775 | 390 | dark | **none** | | | **0.0** | **none** | 0 | 0 | 655 |
| 775 | 390 | light | **none** | | | **0.0** | **none** | 0 | 0 | 655 |

`dropped` was 1 and `owned` true on all twelve. The light rows run a higher node
count because `pre-light.js` genuinely turns the mode on rather than toggling a
class (10.3), which loads more of the app; it is not the band.

257 is a tiered card, so its drawn tab takes the card's resting scale and
measures 27.9 x 41.4 rather than the 27 x 40 the rule asks for; 265 has no tier
and measures exactly 27 x 40. Both are the theme's own tab at the theme's own
size, which 265 shows and the 1.24 page's 27.8 x 41.2 on 257 confirms.

775 is the sparse case: Stash answers its shared silhouette for `image_path`,
`portraitPath` returns null, and the page draws neither new control, which is
what the 1.24 page does there (Stash renders no header image, so the stage is
never built). With the photo tab absent the card's dossier tab is back at the
picture's mid-height rather than standing 44px down making room for a control
that is not there.

---

## N2. The lightbox

**Commit `b1056f9`** (with N1). `pages/src/performer/PageCard.tsx`,
`pages/src/styles/pages.css`, `pages/src/styles/cascade.css`.

### What was wrong

`PerformerCard` wraps itself in a `GridCard` whose surface is an
`<a href="/performers/:id">`, so on the performer page the portrait's click was
the card's self-link: it navigated to the page it was already on and the page
appeared to flicker and do nothing. `PageCard.tsx`'s own comment said "the band
offers the picture another way instead" and there was no other way; the only
consumer of `--refract-pr-shot` is the band's blurred backdrop.

### What was built

Stash's own `LightboxLink` does the work, with the same one-image list
`Performer.tsx` builds for its own (`[{paths:{thumbnail: activeImage, image:
activeImage}}]`), so the picture that opens is the master image rather than a
card thumbnail. It is registered on v0.31.1 (checked in the live registry
alongside `HeaderImage`, `DetailImage` and `PerformerHeaderImage`).

It is rendered over the card, `pointer-events: none`, which is what keeps the
heart, both tabs, the chin's country link, the scene-count link and the card's
own anchor in possession of their own clicks and makes the card's tilt
irrelevant to it. The POINTER's route is a capture-phase handler on the card
slot: React 17 runs capture listeners from the root before the event reaches the
anchor, so `preventDefault()` there stops the navigation the browser would
perform after propagation. It takes the click only when the target is
unambiguously the picture, and leaves alone any `button`, the chin, the count
popovers, the dossier face, and the back photo, which the 1.24 page's stage also
leaves inert.

**The card's link to the performer's own page is not lost for keyboard users**,
and that is the reason the opener is a real named control rather than a hidden
proxy. The anchor is untouched: it is still the FIRST tab stop inside the card.
The lightbox opener is a second tab stop with its own accessible name, and
`Enter` on it opens the picture. Measured tab stops inside the card, before and
after:

**Correction, round 6 N3.** This section claimed that `Enter` on the anchor
still navigates, and on the build this lane shipped it did not: the test was
"inside `.thumbnail-section`", and Stash's GridCard wraps the image in the
card's own self-link, so a keyboard `Enter` on that anchor synthesised a click
whose target was the anchor, which is a child of the section, and the handler
took it and opened the lightbox. The `performer-ship` lane scoped the test to
the picture itself (the image, or the section's own frame around it), so the
anchor's `Enter` navigates. See `docs/briefs/performer-ship/BUILD_LOG.md`.

| | before | after |
|---|---|---|
| 1 | `A` -> `/performers/257` | `A` -> `/performers/257` |
| 2 | the favourite button | the favourite button |
| 3 | `A` -> the country filter | `A` -> the country filter |
| 4 | `A.stash-perf-country` | `A.stash-perf-country` |
| 5 | `A.stash-perf-scenes` | `A.stash-perf-scenes` |
| 6 | `BUTTON.refract-card-flip-btn` "Flip card" | **`BUTTON.btn.btn-link` "View the photo at full size"** |
| 7 | | **`BUTTON.refract-pr-pp-flip` "Show back photo"** |
| 8 | | `BUTTON.refract-card-flip-btn` "Flip card" |

### Before and after, measured

257 at 1600 dark, a real click at the picture's centre:

| | 1.24 page | owned, before | owned, after |
|---|---|---|---|
| what the picture is | `BUTTON.btn.btn-link`, 350.6 x 525.9 | `A href="/performers/257"` inside `PerformerCard` | the same `A`, with Stash's `LightboxLink` over it |
| `.Lightbox` after the click | **1** | **0** | **1** |
| `[class*="Lightbox"]` after the click | 16 | 0 | **16** |
| the image opened | `http://127.0.0.1:9998/performer/257/image?t=1786727552` | none | **the same URL** |
| its natural size | 1600 x 1480 | n/a | **1600 x 1480** |
| its box | `[329, 28, 943, 872]` | n/a | **`[329, 28, 943, 872]`** |
| route after the click | unchanged | unchanged | unchanged |
| `Escape` | closes, `.Lightbox` 0 | n/a | **closes, `.Lightbox` 0** |
| a real `Enter` on the opener | n/a | n/a | **`.Lightbox` 1, 16 nodes** |
| uncaught errors | 0 | 0 | **0** |

The 16 is the review's own count and it is `[class*="Lightbox"]`; `.Lightbox`
itself is one node on both pages. performerSource reports 257's master as
3598 x 3328 and Stash serves it down to 1600 on its widest side, which is why
`naturalWidth` is 1600 on the 1.24 page too: the two pages open the same URL and
get the same bytes.

### The opener's focus ring

It is two tones, because the ground it sits on is a PHOTOGRAPH, which is the
one ground the house ring cannot be trusted on: 6.6's pair is a border-colour
change plus a 2px shadow at 0.15, and this control has neither a border nor a
ground of its own. The first build took that pair anyway and measured
`rgba(168, 85, 247, 0.28) 0 0 0 2px inset, rgba(168, 85, 247, 0.18) 0 0 0 6px
inset`, which is 1.25:1 against a bright portrait. It is now
`rgb(192, 132, 252) 0 0 0 2px inset, rgba(0, 0, 0, 0.6) 0 0 0 4px inset`: the
accent line with a dark hairline just inside it, so one of the two always has
something to read against. An outline would be clipped by the card's own
radius, which is why it is inset.

Sampled from rendered pixels down the card's left edge, focused, 13 rows 40px
apart on 257 at 1600 dark. Focus emulation on, a real `Tab` pressed first, the
ring read after a settle:

| | worst | best | at 3:1 or better |
|---|---|---|---|
| the accent line against its own dark hairline | **3.46:1** | 5.85:1 | 13 of 13 |
| the dark hairline against the photograph | 2.05:1 | 7.76:1 | 10 of 13 |
| better of the two, per row | **3.50:1** | | **13 of 13** |

The accent line alone reads 1.25:1 against the skin at the row where the
photograph is brightest, and the dark hairline reads 2.05:1 where the
photograph is darkest; there is no row where both fail, which is the point of
a two-tone ring and the reason the single-tone one was not kept.

On 775, where Stash answers its silhouette, there is no opener and no
`LightboxLink`, which is what the 1.24 page does there.

---

## N5. The confirmation dialogs were not focus-trapped

**Commit `582d0de`.** `pages/src/confirmFocus.ts`.

### What was wrong

`useCancelFocus` put the initial focus on Cancel, which is right and is
`performer-fixes-4`'s cure for a dialog whose first tab stop was the
destructive button. Cancel is the LAST focusable in the dialog, so the cure left
a modal with no trap. Measured on 257 at 1600 dark, a real click on Delete then
one real `Tab`:

| | before |
|---|---|
| focusables in the dialog | 2: `BUTTON.btn.btn-danger "Delete"`, `BUTTON.btn.btn-secondary "Cancel"` |
| the modal's own `tabindex` | `-1` |
| focus on open | `BUTTON.btn.btn-secondary "Cancel"` |
| after one real `Tab` | **`BODY`**, `modal.contains(activeElement)` **false**, `.modal.show` still **1** |

react-bootstrap's `enforceFocus` does not answer this: it pulls focus back when
something OUTSIDE the modal receives focus, and walking off the end of a dialog
gives focus to nothing.

### What was built

`Tab` wraps, and it wraps to the MODAL ITSELF rather than round to the first
focusable. react-bootstrap gives the modal `tabindex="-1"` for exactly this, and
it is the stop that keeps the safety the initial focus bought: the footer is
confirm-first, so wrapping round would put Delete one blind `Tab` from the
dialog opening, which is the defect the initial focus was moved to fix. From the
modal the browser's own walk carries on into the footer, so the destructive
button stays reachable by keyboard without ever being the first thing the
keyboard lands on, and `Enter` on the modal does nothing at all. A `keydown`
listener in the capture phase on the document, live only while the dialog is
open, with the same hook's lifetime.

### Before and after

257 at 1600 dark, a real click to open and real keys after it. "ops" counts
mutations the guard saw.

| | Delete before | Delete after | Auto tag before | Auto tag after |
|---|---|---|---|---|
| focus on open | Cancel | Cancel | Cancel | Cancel |
| after one `Tab` | **`BODY`, outside the modal** | **the modal `div`, INSIDE it**, dialog up, ops 0 | **`BODY`, outside** | **the modal `div`, INSIDE it**, dialog up, ops 0 |
| `Tab` then `Enter` | dialog up, ops 0 | **dialog up, ops 0** | dialog up, ops 0 | **dialog up, ops 0** |
| `Tab` twice | (not measured) | **`BUTTON.btn.btn-danger "Delete"`, inside**, dialog up, ops 0 | | |
| `Tab` twice then `Enter` | dialog up, ops 0 (because focus was on BODY) | **`PerformerDestroy {"id":"257"}` on the wire, guard refused, route to `/performers`** | | |
| `Enter` alone | closes, ops 0, focus back on the opener | **closes, ops 0, focus back** | closes, ops 0 | **closes, ops 0, focus back** |
| `Escape` | closes, ops 0, focus back | **closes, ops 0, focus back** | | |
| uncaught errors | 0 | 0 | 0 | 0 |

The one behaviour that deliberately changes for the worse-sounding: `Tab` twice
then `Enter` now deletes where it previously did nothing. That is the point. It
was doing nothing because the keyboard had left the dialog, and the destructive
button was reachable only by `Shift+Tab`. Three deliberate keystrokes with the
button visibly focused is a dialog working; two blind ones were the defect.
`findPerformer(id:257)` still reads `updated_at 2026-08-14T18:12:32+01:00`.

`Shift+Tab` is handled in the same listener (from the first focusable and from
the modal itself it goes to the last stop) and is NOT measured here: the shared
probe's key step carries no modifier, and this lane wrote no private probe step.
Worth a step on the shared probe rather than a copy in one lane.

**The other owned pages carry verbatim copies of this file and need the same
change.** THREE, not four: `pages-tag/src/confirmFocus.ts`,
`pages-studio/src/confirmFocus.ts` and `pages-group/src/confirmFocus.ts` all
hashed `d4ba305fdc22` identically with `pages/src/confirmFocus.ts` before this
commit. `pages-scene` and `pages-front` have no copy. The fix is the same file
and the same test; it is a shared-module change and belongs with whoever takes
the shared modules, or three one-file commits.

---

## The Stash ID pill (relayed from review5-studio N1)

**Commit `b73736e`.** `pages/src/performer/Readout.tsx`,
`pages/src/styles/pages.css`.

### What the measurement actually found

The relayed item asked to check whether the owned page prints `stashdb.org`
where the 1.24 page printed the UUID. It prints `stashdb.org`, but **the 1.24
page does not print the UUID either**, so the finding is bigger than the relay
assumed and smaller in one respect. Measured on 257 at 1600 dark, the anchor's
own text read with a `Range`:

| | Stash's own page | 1.24 page | owned, before | owned, after |
|---|---|---|---|---|
| the anchor's text | **the UUID** (`StashIDPill` renders `<span>{endpointName}</span><ExternalLink>{stash_id}</ExternalLink>`) | `StashDB` | `stashdb.org` | `stashdb.org` |
| the UUID as selectable text | yes | **none** | **none** | **`012bfcc4-fbfa-442d-b284-992614f325d0`** |
| `title` | none | the bare UUID | the bare UUID | **none** |
| `href` | the UUID | the UUID | the UUID | the UUID |

So the identifier was lost on BOTH of Refract's renderings of this page,
relative to Stash's own, which is inventory rule 8 rather than a difference
between the two Refract pages. A `title` is not text: it cannot be selected, it
goes the moment the pointer moves, and a touch device never shows it.

### What was built

The owned tag page's shape, verbatim in approach: the pill keeps the host and
the link, the value sits beside it as selectable text, and the `title` goes,
because a tooltip that repeats visible text is noise. `--fs-sm` at 500 is the
rung the band's chips already sit on, so the census gains no size and weight
pair; `font-variant-numeric: tabular-nums` because it is a machine string; and
`word-break: break-all` so a 36-character identifier wraps instead of pushing
the band sideways.

Measured after, `Range`-read, both modes and both widths:

| width | mode | pill | value | box | size/weight | colour |
|---|---|---|---|---|---|---|
| 1440 | dark | `stashdb.org` | `012bfcc4-fbfa-442d-b284-992614f325d0` | `[1005.7, 492.5, 224.8, 15.7]`, one line | 11.2px / 500 | `rgba(255, 255, 255, 0.55)` |
| 1440 | light | `stashdb.org` | same | `[1005.7, 492.5, 224.8, 15.7]` | 11.2px / 500 | `rgba(0, 0, 0, 0.65)` |
| 390 | dark | `stashdb.org` | same | `[206.7, 1262.7, 126.6, 31.3]`, two lines | 11.2px / 500 | `rgba(255, 255, 255, 0.55)` |
| 390 | light | `stashdb.org` | same | `[206.7, 1262.7, 126.6, 31.3]` | 11.2px / 500 | `rgba(0, 0, 0, 0.65)` |

265 reads `c604de77-b8ee-4508-9091-94d33160ccd1` the same way. Horizontal
overflow is 0 at 390 in both modes, which is what `break-all` is there for.

### Contrast, from rendered pixels

`tools/measure`'s sampler, modal pixel of the value's own box on a full
screenshot at 1600:

| | ground | ink composited | ratio |
|---|---|---|---|
| the UUID, dark | `rgb(21, 21, 25)` | `rgb(150, 150, 152)` | **6.17:1** |
| the UUID, light | `rgb(254, 254, 254)` | `rgb(89, 89, 89)` | **6.95:1** |

Both are `--text-muted` over the read-out plate, which is the rung every other
label on that plate sits on, so the value inherits a floor the band already
guarantees rather than asking for a new one.

---

## N4. The ledger row, not a build

**Not a code change.** `docs/briefs/owned-pages/LEDGER.md`, Theme-wide.

The card's stat strip rounds a star rating to two decimals
(`refract.js:12693`, `Math.round((ratingNum / 2) * 100) / 100`, which prints
`4.75` for `rating100` 95) where Stash's own `RatingSystem` prints `4.8`. The
1.24 page's header card takes a different path and prints `4.8`, so the two
agree there. The owned page is the first surface where the grid strip and
Stash's star row share a viewport, which is why it shows up here. Two more
sites carry the same expression and would move with it: `refract.js:9686`
(`refractFlipRating`, which exists specifically so a card's back and front
agree) and `refract.js:12372`.

This is the theme's library-wide card code in `refract.js`, which this lane does
not touch, so it is a row and it names what it needs: one rounding in one place,
or a decision that the strip's second decimal is deliberate. The ledger row also
records the thing that runs the other way and is already right: the owned page's
age read-out. 257 died in 2017 and the owned card reads `AGE 23` with
`AGE AT DEATH 23 (1994-08-23)` and `DIED 2017-12-05` in the read-out, while the
1.24 page reads `AGE 32`, an age computed to today from a dead performer's
birthdate.

---

## The route map

`docs/briefs/owned-pages/PERFORMER_ROUTE_MAP.md` section 2, two rows. The
`PerformerHeaderImage` row (2a) and the header-photo-flip row (2b) now read
**KEPT, built**, each with the numbers that prove it and a pointer to this log.
Those two rows were the open half of the rollout gate at `:522-523`
("default flips only after a release with zero reports and after slice 2 (the
flip) lands, because a default that loses the flip tab would violate P6"). The
tab had landed; the photo had not. It has now.

---

## Stability, and the rest of the gate

**Five cold loads**, 257 at 1600 dark, no seed, each a fresh document and a
fresh Chrome profile. `dRight` and `dMidY` are the photo tab's own right edge
and centre against the picture's; `dossierDMidY` is the card's tab against the
same centre.

| load | owned | dropped | errors | overflow | nodes | tab box | opacity | dRight | dMidY | dossier dMidY | lightbox covers the picture | UUID |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | yes | 1 | 0 | 0 | 1508 | `[375.4, 350.1, 27.9, 41.4]` | 0.85 | 0.0 | 0.0 | 45.5 | yes | yes |
| 2 | yes | 1 | 0 | 0 | 1493 | `[375.4, 350, 27.9, 41.4]` | 0.85 | 0.0 | -0.1 | 45.5 | yes | yes |
| 3 | yes | 1 | 0 | 0 | 1493 | `[375.4, 350.1, 27.9, 41.4]` | 0.85 | 0.0 | 0.1 | 45.6 | yes | yes |
| 4 | yes | 1 | 0 | 0 | 1493 | `[374.7, 351.5, 27.8, 41.2]` | 0.85 | 0.1 | -0.1 | 45.2 | yes | yes |
| 5 | yes | 1 | 0 | 0 | 1493 | `[374.8, 351.2, 27.8, 41.2]` | 0.85 | -0.1 | 0.0 | 45.3 | yes | yes |

The absolute boxes move by up to 0.7px between loads and the deltas do not,
which is the right way to read them: the card carries the theme's resting
scale and the tier frame, so the PICTURE's own box moves by the same amount and
the tab stays flush and centred on it. Node count is 1493 on four of the five
and 1508 on the first, and the 15 are a plugin's late arrival rather than
anything here (the same spread is in the before runs).

**Five hand-over round trips** in one document, flipped to the back first, real
clicks on More actions and on the return control:

| | picture | tab title | slot classes | lightbox opener | band in the document | Stash's header | errors |
|---|---|---|---|---|---|---|---|
| after the flip | `scene/61939/screenshot` | Show front photo | `refract-pr-card is-back has-photo-flip` | yes | yes | 0 | 0 |
| handed over, 1 to 5 | absent | absent | absent | absent | **no** | **1** | 0 |
| back, 1 to 5 | `scene/61939/screenshot` | Show front photo | `refract-pr-card is-back has-photo-flip` | yes | yes | 0 | 0 |

Identical on all five, and the flipped face survives every one of them, which is
the standby stage doing its job: the tree leaves the document rather than
unmounting, so the picture it was showing is still the picture it is showing.
A real hover over the portrait between trips changes nothing either.

**`PROBE_RESIZE`, both directions**, 257 dark:

| | ending width | errors | overflow | tab box | dRight | dMidY | dossier dMidY | lightbox covers the picture |
|---|---|---|---|---|---|---|---|---|
| `390x844,1600x1000` | 1600 | 0 | 0 | `[374.5, 351.8, 27.8, 41.1]` | 0.0 | 0.1 | 45.3 | yes |
| `1600x1000,390x844` | 390 | 0 | 0 | `[269, 153.6, 27.8, 41.1]` | 0.0 | 0.0 | 45.2 | yes |

Both land on the same numbers as a cold load at that width, so nothing freezes
at a breakpoint in either direction.

**Cost.** 257 at 1600 dark, the base dist against this one on the same rig, two
runs each:

| | before | after |
|---|---|---|
| document nodes | 1484, 1484 | 1493, 1493 |
| band subtree | 414 | 423 |
| card subtree | 133 | 141 |
| style-recalc x30 (ms) | 705.9, 737.4 | 647.9, 669.1 |
| uncaught errors | 0 | 0 |
| horizontal overflow | 0 | 0 |
| tab stops inside the card | 6 | 8 |

Nine nodes for two controls, and the recalc probe is the same number inside its
own spread. The two extra tab stops are the two new controls; nothing left the
list.

### Shots

`docs/briefs/performer-inventory/shots/`:

- `card-front-1600-dark.png` - the photo tab at rest on the picture's right
  edge, 257 at 1600 dark.
- `card-back-1600-dark.png` - the same card after one real click on it: the
  second picture in the card's own frame, with the name banner, the tier ribbon,
  the chin and the stat strip all where they were.
- `rail-hover-1600-dark.png` - the rail under a real pointer: the photo tab and
  the dossier tab, 44px apart, one glyph each.
- `lightbox-focus-ring-1600-dark.png` - the left edge with the lightbox opener
  focused, which is the strip the ring numbers above were sampled from.

---

## What this lane did not do

- **N3, the switch's help text.** It names two losses that are Stash's and not
  the two that were Refract's. With N1 and N2 built, the sentence the row needs
  is different from the one the review asked for, and the settings copy lives in
  `refract.js`, which this lane does not touch. It belongs to whoever owns that
  file; the honest sentence now is that the flip and the lightbox are both on
  this page, so the row needs nothing added about them.
- **The N4 rounding**, for the same reason: `refract.js`.
- **The three other bundles' copies of `confirmFocus.ts`.** Named above.
- **The dossier face itself.** Unchanged, deliberately: the review's ruling says
  the card back the grid draws is a different thing and stays as it is. Only its
  tab moved, and only on this page.

## What the template got wrong for this page

- **"Your own probe port" is not enough when six other lanes are live.** Five
  JS dev plugins appeared mid-lane with ids sorting after this lane's, so all of
  them loaded first. `pre-solo` reporting `dropped: 1` on every run is what says
  the numbers are this bundle's; without that report the log would be claiming
  it on arithmetic about ids.
- **The rule-walk instrument returns false absences.** 10.1 warns about two
  causes (a scan that stops at the first foreign sheet, and one that does not
  recurse into grouping rules) and this was neither: 19 sheets and 9,405 rules
  were walked and the hits were still empty for rules that were demonstrably
  applying. Trust `getComputedStyle`.
- **A focus ring cannot be read in the evaluate that focuses the element.** The
  theme transitions `box-shadow` on `.btn`, and the interpolated start value of a
  two-layer inset shadow from `none` is two transparent zero shadows, which
  reads exactly like a rule that did not apply.
- **`PROBE_ACTIONS` has no key step**, so a sequence of "click, then press a
  key, then click again" has to be split across runs or driven by `PROBE_KEYS`
  after every action. And it has no modifier for keys, which is why `Shift+Tab`
  above is reasoned rather than measured.
