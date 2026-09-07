# theme-polish-2

Three faults the round-2 fix lanes handed back that live in the theme's
own files rather than in an owned bundle. Branch `theme-polish-2` off
`entity-pages` at `c254af0`.

## The rig

| Piece | What |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-themepolish2`, `tools` junctioned to the main tree |
| Probe | private copy of `probe.js` and `stamped.sh` on port 9258, `PROBE_LANE=theme-polish-2`, in the session scratchpad under `tp2/` |
| Servers | the user's Stash behind the auth proxy on `:9998` (REAL database, read only, `pre-guard.js` on every run) and the clean fixture on mini through the tunnel at `:9997` |
| Guard | every run carries `pre-guard.js`; no run reported a swallowed mutation it did not expect |
| Deploy | the theme's deploy dir on this box belongs to the overseer and was never written. The fixture's plugin dir took this lane's `css/` and `refract.js` for its before and after, restored from `scratchpad/fixture-mirror` at the end |

### Two additions to the rig, both in the private copy

**`PROBE_DRAG="x,y,dx,dy,steps[,pauseMs]"`** presses a real left button
at `x,y`, dispatches `steps` `mouseMoved` events each advancing by
`dx,dy` with the button held, and releases at the final point. A drag is
not reproducible any other way: a synthetic `MouseEvent` does not drive
slick's handlers and does not produce the click a real release produces.
`steps: 0` gives a plain click, which is the control the fix has to keep
working. Also records `location.pathname` before and after into
`window.__dragNav`.

**`tp2/glyph.js`**, a composited-legibility reader for text ON ARTWORK.
`pngsample.js`'s modal-pixel "ground" is the wrong ground for this case:
on a bright photograph the mode IS the photograph, so a white glyph
standing on its own dark halo reports 1.05:1 while being perfectly
readable, and a black shadow can BE the mode and report 12:1 for a
glyph that is not there. `glyph.js` reports the 95th-to-5th luminance
spread inside the glyph box instead, which is the separation a reader
actually sees. `tp2/asciimap.js` prints the same box as a luminance ramp,
which is what settled every disagreement between the two metrics.

### What a CSSOM rewrite can and cannot show

`:9998` has the real library and the only rated studio, and its deploy
dir is not this lane's to write, so the two CSS changes were applied to
the live sheet in place through CSSOM (`tp2/pre-cssom.js`), at the
rules' own positions, with no `!important` added and nothing injected.
Both are additions to existing rules, which is the case CSSOM handles
exactly. Every run asserts the rewrite landed (`cssom.done`) and the
expression reports it beside the numbers, so a run that measured the
unmodified sheet cannot be mistaken for a fix that did nothing. The
fixture on mini took the real files, so items 1 and 3 also have a
deployed-build reading.

---

## Item 1. The gallery and group rating badge hung outside the card

`css/03_cards.css`. Ledger row raised by entitygrids-fixes-2.

**Cause.** Stash's `.rating-banner` is a diagonal ribbon meant to run off
the corner of a card: `left: -48px; top: 14px; transform: rotate(-36deg)`
(`ui/v2.5/src/index.scss`). Refract replaces it with a square badge and
re-pins it, but the position rule named performer, scene and studio
cards and the performer hero only; `08_misc_mid.css` pins the image
card's pill separately. Gallery and group cards were in neither list, so
they kept the ribbon offsets under a 56px square badge.

**Measured before**, clean fixture, dark, 1440, one rated gallery and one
rated group:

| Card | position | left | top | transform | box | inset from card | visible |
|---|---|---|---|---|---|---|---|
| gallery | absolute | -48px | 14px | rotate(-36deg) | 78.22 x 78.22 (a 56px square's rotated bounding box) | -47.22, 9.89 | **0.396** |
| group | absolute | -48px | 14px | rotate(-36deg) | 78.22 x 78.22 | -51.11, 10.89 | **0.347** |

Reference on `:9998`, the rated studio card (Vixen, 171), same run shape:
`absolute`, `left 6.3px`, `top 6.3px`, `transform none`, `56 x 56`,
visible `1.000`.

**Fix.** Six selectors added to the existing position rule: gallery,
group and movie, each with its `.grid-card`-qualified twin, matching the
shape the rule already used for performer and scene. `.movie-card` is
the pre-rename alias of `.group-card` and the theme pairs them
everywhere else. No new declaration, no `!important`, no change to any
card already in the list.

**Measured after**, same runs, and at 390 and in light as well:

| Card | width | mode | left | top | transform | box | visible |
|---|---|---|---|---|---|---|---|
| gallery | 1440 | dark | 6.3px | 6.3px | none | 56 x 56 | **1.000** |
| gallery | 1440 | light | 6.3px | 6.3px | none | 56 x 56 | **1.000** |
| gallery | 390 | dark | 6.3px | 6.3px | none | 56 x 56 | **1.000** |
| group | 1440 | dark | 6.3px | 6.3px | none | 56 x 56 | **1.000** |
| group | 1440 | light | 6.3px | 6.3px | none | 56 x 56 | **1.000** |
| group | 390 | dark | 6.3px | 6.3px | none | 56 x 56 | **1.000** |

Identical to the studio card's `6.3px / 6.3px / none / 56 x 56 / 1.000`.

**The one number that is not identical, and why it should not be.** The
badge's inset from the CARD's top-left is 7.3, 7.3 on a studio card,
14.3, 14.3 on a group card and 18.19, 13.3 on a gallery card. The
containing block differs by card type and that is the correct answer
rather than a near miss: on a studio card the banner is a child of
`.studio-card__details`, so it resolves against the card, and on a
gallery or group card it is a child of the header link, so it resolves
against the ARTWORK box, which is where a performer card and a scene
card put theirs too. The remaining spread is those cards' own padding:
`.gallery-card .thumbnail-section` carries `0.85rem` horizontal padding
on purpose (08_misc_mid, so the cover and the title share a left edge)
against `0.5rem` on the group card. Same 0.45rem from the picture's
corner in every case.

**Regression check**, `:9998`, rating-sorted, dark, 1440, with and
without the rewrite: studio `6.3 / 6.3 / 56 x 56 / 1.000` both ways, 40
scene cards `6.3 / 6.3 / 67.7 x 67.7 / 1.000` both ways. The change adds
selectors to a rule and cannot alter what already matched, and the run
says so rather than the reasoning.

**Known and accepted.** On a gallery or group card the badge's
containing block is the header link, which is `overflow: hidden` for the
rounded cover crop and the hover scale, so the badge's outer glow is
clipped at the picture's top-left corner where a studio card's is not.
Moving the badge out of the header would be a React node move, which
rule 7 of the lane template forbids, and the image card's pill has
shipped inside an `overflow: hidden` box since it was written.

---

## Item 2. The studio overlay flipped its ink with the mode over a photograph

`css/04_filters.css`. Ledger row raised by entitygrids-fixes-2.

**Cause, confirmed by walking every sheet for the rule that set
`color`.** The winner on a gallery card's overlay link, in both modes,
was the theme's base link ink:

```
refract/css  body.stash-liquid-glass a:not(.btn):not(.nav-link):not(.dropdown-item):not(.page-link)
             color: rgba(var(--fg-rgb), 0.85)     not !important
```

`04_filters.css` already carries the 3.1 rule 4 carve-out for this exact
element, and its own comment says the overlays are "the only ones
carrying a text-shadow" and so keep the light ink. But it names
`.scene-card`, and the overlay was never a scene-card element: Stash
renders one `StudioOverlay` component from three call sites in v0.31.1
(`SceneCard`, `GalleryCard`, `ImageCard`), all through `GridCard`'s
`overlays` slot. So two of the three stayed on the flipping token,
measured `rgba(255,255,255,0.85)` in dark and `rgba(0,0,0,0.85)` in
light on `/studios/1026/galleries` and `/studios/1026/images`, both over
the same photograph, both carrying the black `0 0 3px` shadow that only
a light ink has any use for.

**How this was measured, and one wrong turn worth recording.** The first
reading took the ink's contrast against the artwork sampled through a
canvas from the card's own `<img>`, which is the right ground for
unshadowed text and the wrong one here: it says the white ink sits at
1.34:1 on a pale cover, which would condemn a scene card that has
shipped and passed two review rounds. Shadowed text on a photograph
stands on its own halo, not on the picture. The number below is the
95th-to-5th luminance spread inside the glyph box, read from the run's
own screenshot, and `asciimap.js` was used to look at every box that
disagreed with the artwork-contrast reading. Twenty-two covers, four
gallery and twelve image (ten on screen), each in both modes.

**Measured before**, floors across the covers:

| Route | mode | ink | floor | worst covers |
|---|---|---|---|---|
| galleries | dark | `rgba(255,255,255,0.85)` | 11.18 | 15.27 / 12.06 / 12.30 / 11.18 |
| galleries | light | `rgba(0,0,0,0.85)` | 9.15 | 10.59 / 15.35 / 9.15 / 12.30 |
| images | dark | `rgba(255,255,255,0.85)` | **1.83** | 1.83, 1.83, 2.12, 2.56, 2.86, 3.14 |
| images | light | `rgba(0,0,0,0.85)` | **1.60** | 1.60, 5.13, 5.39 |

Which is the shape of the fault rather than a mode fault: a black ink
dies on a dark cover and a white one dies on a pale cover, so with the
ink flipping, about half the library's covers were unreadable in each
mode, and a different half in each.

**Fix, and why it is three declarations rather than one.** Scope the
carve-out to `.grid-card`, which names all three call sites and nothing
else and keeps the (0,6,2) needed to beat the base rule's five classes.
Pinning the ink alone would have been a regression, not a fix: with
Stash's single `0 0 3px #000` unchanged, white ink in light mode took the
gallery floor from 9.15 to **2.53**. So the shadow is the other half.

Candidates, all measured through CSSOM on the same 22 covers:

| Candidate | ink | shadow | floor over all four runs |
|---|---|---|---|
| shipped | flipping 0.85 | Stash's `0 0 3px #000` | 1.60 |
| ink only | white 0.85 | Stash's | 2.53 |
| S1 | white 0.85 | four layers, 2 / 4 / 1px3 / 10px | 4.17 |
| S2 | white 0.85 | four layers, 1 / 3 / 6 / 12px | 2.49 |
| S4 | white 1.0 | two layers, 2 / 4px | 2.33 |
| **S3, shipped** | **white 1.0** | **four layers, 2 / 4 / 1px3 / 10px** | **4.70** |

Two results there are not what reasoning predicts. A WIDER halo is
worse: `.studio-overlay` carries `opacity: 0.75`, so the ink composites
at 0.75 over its own shadow and a 12px spread darkens the glyph as much
as the ground (S2, floor 2.49). And the ink wants to be opaque rather
than the 0.85 the flipping rule used, because 0.75 effective is already
the recede that alpha was for (S1 against S3, 4.17 against 4.70).

**Measured after** (S3), same 22 covers:

| Route | mode | floor | readings |
|---|---|---|---|
| galleries | dark | 13.43 | 15.74 / 13.43 / 15.12 / 14.05 |
| galleries | light | 5.22 | 5.22 / 12.91 / 5.79 / 6.97 |
| images | dark | 4.70 | 11.15 / 4.87 / 7.28 / 8.58 / 10.46 / 9.28 / 6.05 / 4.77 / 4.70 / 5.80 |
| images | light | 4.70 | 11.15 / 4.78 / 7.59 / 8.48 / 10.51 / 9.42 / 6.06 / 4.75 / 4.70 / 5.80 |

Dark and light now read the same picture the same way to within 0.2,
which is JPEG decode noise between runs, because nothing about the
overlay flips any more. The floor moves 1.60 to 4.70.

**What it costs.** Two gallery covers that were pale enough for the black
ink to do well in light mode read lower than they did (10.59 to 5.22,
9.15 to 5.79). Both are above the 4.5 bar, both now match their own dark
reading, and the covers that were unreadable at 1.60 and 1.83 are the
ones the change is for.

---

## Item 3. The home carousel navigates on a mouse drag

See below.
