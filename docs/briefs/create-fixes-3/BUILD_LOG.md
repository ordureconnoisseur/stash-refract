# Build log: create page fixes, round 3 (create-fixes-3)

| | |
|---|---|
| Tree | `C:\Users\ethork\Projects\stash-refract-createfix3`, branch `create-fixes-3`, from `entity-pages` at `a74c620` (dock router fix included) |
| Brief | review2-create (`22b617d`) findings N1 to N11; N12 as ledger rows only |
| Bundle | `pages-create/` only. `refract.js` and the theme's CSS untouched (`git diff a74c620 -- refract.js css` is empty) |
| Rig | probe copy on port 9242, `PROBE_LANE=create-fixes-3`; substituting proxy (`subproxy.js`, the create lanes') on :9277 serving this tree's manifest over the auth proxy :9998; prescript = review2-create's `pre.js` (the shared `pre-all.js` unedited, then the body recorder, the `refract.ownCreatePage` seed, the state snapshot, the 700ms interval counter); `pre-slow.js` (this lane) holds a scraper's record read for 4s so the reading state can be framed |
| Writes | none. Every mutation swallowed by the guard (only the rig's `ConfigurePlugin` line in each run). No deploy. `{ configuration { ui } }` carries no own-page or preview key after the runs |

Commits: `4f70bbd` stage 1 (all eleven fixes); `c92b4c6` stage 2 (faces in
view load at once, the light calendar button); `31f827a` the ledger; the
commit carrying this log.

Shots are JPEG in `shots/`; numbers were read from the probe on the lossless
PNGs in the lane's scratch.

## The findings

**N1. Mouse wheel over the faces.** A non-passive `wheel` listener on the row
turns a vertical wheel into sideways movement only while the row can scroll
and is not at its end in that direction; at either end the event is left
alone and the page scrolls. A wheel whose horizontal part is the larger
(trackpad swipes), Shift, Ctrl (zoom), Alt and Meta are left to the browser.
Line and page delta modes are scaled. Mona Azar (31), 1440 x 700, real
`mouseWheel` events after a pointer move:

| step | row scrollLeft | page scrollY |
|---|---|---|
| before | 0 of 1046 | 271 |
| wheel down 100 | 100 | 271 |
| 12 more wheel down 120 | 1046 (end) | 271 |
| row at its end, page at 200, wheel down 60 | 1046 | 260 (page moved) |
| then wheel up 120 | 926 | 260 |
| row at 0, wheel up 120 | 0 | 151 (page moved) |
| horizontal wheel 200 (trackpad) | 200 (browser's own) | 271 |
| Shift plus wheel 120 | 320 (browser's own) | 271 |

`shots/d1440-n1-wheel-end.jpg`.

**N2. A nameless scraper read.** `readRecord` now merges: any field the read
record lacks is taken from the picked result; links that are only a site's
front page (path `/`, no query) are dropped from both, and the read's own
links win over the picked result's when it has any; a read with no name on
either side is reported as "<source> could not read this record." instead of
composed. Pornhub "Kenzie Anne" (the server answers the read with
`{name: null, urls: ["https://www.pornhub.com/"]}`; the search result carries
`https://www.pornhub.com/pornstar/kenzie-anne`): card banner "Kenzie Anne",
`aria-label` "New performer: Kenzie Anne", one link line, which is the
search result's own performer page, not the front page.
`shots/d1440-n2-composed-pornhub.jpg`. Freeones (a full
read) composes from its own record as before (born March 9, 1993, United
States, measurements).

**N3. The hand-back asks about a kept, changed draft.** From the search
stage with a kept, changed draft, "Use Stash's form ..." asks first:
"Drop your changes to Kenzie Anne and open Stash's form? They are not saved
anywhere and do not go across. Cancel keeps them." (by hand: "Drop what you
filled in for ..."). Cancel: stage, kept line and focus on the link stay. OK:
Stash's form with the typed name. The composed stage's hand-back still asks
nothing, because its own words say everything else is left behind.

**N4. A failed chosen picture on the card.** The card is given the chosen
picture only while it has not failed; a failed one gives the card no picture
(Stash's own no-picture state). The ambient glow follows the same choice.
Mona Azar, "+", `https://127.0.0.1:9/no-such-picture.jpg`: frame "Did not
load", caption warning, card image is Stash's 1x1 transparent no-picture
GIF, no alt text drawn. `shots/d1440-n4-bad.jpg`.

**N5. Source menu items at 44.** In the house touch floor block
(`max-width: 768px` or a coarse pointer): 44 x 8 items at 768, 600 and 390,
dark and light; 40 on the desktop widths. `shots/l390-sw-menu.jpg`,
`shots/d768-sw-menu.jpg`.

**N6. The drop question names what is on screen.** "Drop your changes to
Kenzie Anne? They are not saved anywhere. Cancel keeps them, and "Go back to
them" under the search field returns to them." (by hand: "Go back to it").
Measured with a kept draft and "Add Zqxv Plorbington by hand", and with
another card; the "Go back to them" line is under the field in both
(`shots/d1440-n6-stage.jpg`).

**N7. No indefinite load timers or sweeps.** An `IntersectionObserver` on
the row (root the row, 80px sideways margin) marks which frames are in view.
Frames out of view are `is-pending` (a plain tile, no sweep) and stay
`loading="lazy"`; frames in view are `is-loading` with the sweep and load
`eager` (Chrome's own lazy margin inside a sideways scroller left the frame
at the faded edge unstarted, sweeping for good: measured 1 such frame before
this). The 700ms re-read runs only while a frame in view is waiting, and for
at most 28 ticks (about 20s); scrolling new frames into view starts it again,
and a later picture still reports through its load event. Mona Azar at 1440,
cold cache, never scrolling the row: t0 16 sweeping and 14 pending; t3 5
sweeping; t25 0 sweeping, 0 live intervals (stopped after 7 ticks once the
frames in view settled). Before the eager change, with a frame stuck: the
interval still stopped at its 28-tick cap, 1 sweep left. Review's number for
comparison: 26 ticks at 17s and still live, 15 sweeps.

**N8. Field sizes from the scale.** The Mint's 24px arrival and 20px answer
sizes are not rungs. 20 takes `--fs-xl` (21, one pixel off). 24 sits between
`--fs-xl` (21) and `--fs-2xl` (28); the nearer is 21, but that would make
both states one size and lose the step down the Mint draws, so arrival takes
`--fs-2xl` (28). Measured: 28px in the 64px field on arrival and 21px in the
56px field with an answer at 1440, 968 and 807, both modes; the phone keeps
`--fs-lg` (17.5) in its 56px field. `shots/d1440-sw-arrival.jpg`,
`shots/l1440-sw-arrival.jpg`. The comment in `create.css` records the choice.

**N9. The reading chip.** No more opacity, and the chip keeps its size: the
name and facts stay in the flow (hidden) to hold the width, and "Reading
<source>" sits over the chip in body ink at 600, ellipsised if a long source
name outruns a short chip. Pixels: 13.21:1 dark, 12.93:1 light. Width: the
Kenzie Anne chip 118px before and while reading (Pornhub 1440 dark, Freeones
1440 dark, Freeones 390 light); the next chip did not move.
`shots/d1440-n9-reading-pornhub.jpg`, `shots/l390-n9-reading-freeones.jpg`.

**N10. Focus after the hand-back.** After the hand-back, focus goes to
Stash's Name field (`input[name="name"]`, else the form's first visible
field), looked for every 50ms for at most a second while Stash's form
appears. Focus only; nothing in Stash's form is read or written. Measured
from the search stage ("Zqxv Plorbington") and from the composed stage
("Kenzie Anne"): focus `input#name` holding the name.
`shots/d1440-n10-composed-handback.jpg`.

**N11. Finish items.**
- No pictures: the strip drops its empty row, so the "+" is centred under
  the card at every width. 390: card 70 to 320, "+" 171 to 219 (both centred
  on 195); 600 and 768 the same. `shots/l390-sw-empty-strip.jpg`,
  `shots/d600-sw-empty-strip.jpg`.
- Light calendar buttons: the theme paints input-group buttons with
  `--glass-bg !important` (white 0.55 in light) and its own left rim. On this
  page the calendar button now takes the field's `--fill-2` and rim with no
  seam rim: `rgba(0,0,0,0.055)` beside a `rgba(0,0,0,0.055)` field in light,
  `rgba(255,255,255,0.04)` beside the same in dark, at every width.
  `shots/l1440-n11-date-crop.jpg`, `shots/l968-sw-date.jpg`,
  `shots/d390-sw-date.jpg`.
- The phone hand-back: at 768 and below (or a coarse pointer) the link is
  inline with its note and the 44px target is the whole line (a cover on the
  link), so it wraps as one sentence. 390: one paragraph 334 x 61, link and
  note in one flow, the note's last word and the line's top both hit the
  link; 6.25:1 dark, 6.99:1 light from pixels. 600 and 768: one line, 44
  tall. Desktop unchanged (32px line). `shots/d390-sw-handback.jpg`,
  `shots/l600-sw-handback.jpg`.

**N12.** Not built. `docs/briefs/owned-pages/LEDGER.md`, "Owned create page":
the block is rewritten with the review's corrections (prompt, tag creation,
performance and the stash-ID modal closed or ruled as kept departures; the
no-image preview, default ON, `/scenes/new` and the fixtures still open), its
proposed rows (the dock bypass, empty scraper reads, the wheel over one-row
scrollers as a theme-wide question), and the carried fix-lane items.

## Sweep

1440, 968, 807, 768, 600, 390, dark and light: horizontal overflow 0 in
every state measured (arrival, menu, chips, composed with no picture, the
drawer). Console: only the rig's `ConfigurePlugin` line. The 768 run used a
desktop window (no mobile emulation); 600 and 390 the probe's mobile
emulation.

## Open

- The dock-router fix is in this tree's base but was not re-checked on this
  page (not in this lane's list; the ledger row says so).
- The no-picture preview: closed by the overseer's addition below.
- The wheel handler is local to this page; a shared helper for one-row
  scrollers would be the theme's call (ledger row).
- Default ON stays the author's decision, untouched.

## The overseer's addition: Stash's default picture on the preview

The preview with no picture was an empty grey card with the name. It now
shows the picture Stash will give the performer (`pages-create/src/create/defaultFace.ts`).

How Stash picks it (v0.31.1 `internal/api/images.go`, served by
`/performer/<id>/image?default=true`): SFW mode gives one silhouette to
everyone; a custom performer image folder with files in it picks by name
from that folder; otherwise FNV-64a of the stored name, mod the box size,
in a male box (male and transgender male, 6 pictures) or the main box
(everyone else, unset included, 30 pictures). The picture is only served for
a stored performer, by its own name and gender, and Stash's UI has no
placeholder of its own (every card's `image_path` comes from the server).

So the page computes the slot for the draft's name and gender and borrows
the `?default=true` URL of a library performer on the same slot: the bytes
are exactly what Stash will serve for the new performer, and the URL carries
`default=true`, so the theme's own placeholder treatment applies (the accent
recolour filter from `03_cards.css`; the card has no crop guide, as the
pe-crop lane rules for the placeholder). It follows the gender chosen in the
draft and the name as typed (settled 250ms). The library (`id name gender`,
one read) and a check are done once per page: two performers the rule puts
on one picture must be served the same bytes, and two it puts on different
pictures must not; one picture for all (SFW, or a custom folder of one) means
any performer will do; a failed check, an empty library or no library
performer on the slot fall back to Stash's own neutral silhouette (its SFW
`performer.svg`, inline, with `#default=true` so the theme treats it the same).

This server has a custom folder set (`C:\Users\ethork\.stash\Performers`) but
it is empty, so Stash uses its built-in boxes; the check confirmed it.
Measured directly: 1281 performers fill all 30 main slots; on every slot up
to three members are served identical bytes; the 30 slots serve 30 distinct
pictures. The library has no male performers, so a male draft shows the
neutral silhouette (loads at 100 x 150, 2:3).

Frames, card picture `object-fit: cover` at the card's own size (338 x 507
at 1440, 248 x 372 at 390), the theme's filter applied, 0 crop guide nodes,
caption kept ("No picture. Stash gives the performer its default one."):
Pornhub "Kenzie Anne" borrows performer 45 (slot f15) and the by-hand
"Zqxv Plorbington" borrows performer 29 (slot f18), as the rule predicted.
`shots/{d,l}{1440,390}-nd-{pornhub,sparse}.jpg`. This closes the ledger's
"no-image preview" row.
