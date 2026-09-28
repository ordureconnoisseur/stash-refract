# pe-crop: the performer edit crop guide on a placeholder

Branch `pe-crop` from `entity-pages` 8f630f7. Report: a performer with no
image, in the performer EDIT view, showed Stash's purple silhouette with the
crop guide over it ("THE CARD KEEPS THE MIDDLE", "300 x 441 · 1% off each
side"), and the silhouette's feet ran off the bottom of the frame.

## Which page

Both routes land on the same thing. The owned performer page's Edit button
hands over to Stash's own edit panel and drops `refract-owned-performer`, so
`initPerformerEdit` (the theme's enhancement) runs there exactly as it does on
Stash's page with the switch off. Measured on both, before and after; the
numbers are identical. The server UI config carries no `ownPerformerPage`
key, so the author was most likely on the switch-off page.

## Cause

The frame was never cut. At every width and mode, on every image shape, the
stage matched the image box and showed 99.6 to 100% of the file, with no
clipping ancestor (table below). Stash's placeholder art is not cut either:
every file in `internal/static/performer*` was rendered and its opaque rows
end 2 to 6% above the canvas bottom (NoName06.png: rows 7 to 242 of 250).

What hid the feet was the guide's own label: a pill at `bottom: 8px`, 21px
tall, on a 0.62 black plate, over the picture. On 1cunningkitten at 1440 it
sat at y 532 to 553 in a frame running 92 to 561, so the bottom 6.2% of the
picture was under it, which on the silhouette is exactly the feet, and the
plate is close enough to the page colour to read as the frame's edge. It
did the same to every real image. And on a placeholder the whole guide was
noise: there is nothing of the performer to crop.

Two smaller faults found on the way: a picture taller than 2:3 got no
marking at all (the label said "keeps the top", the caption said "no
crop", while the card really trims 19% of a 0.539 image), and a picture
with no trim still drew two dashed 1px lines at the frame edges.

## Fix (commit 2757ddf)

`refract.js`, step 4 of `initPerformerEdit` only:

- the image URL carrying `default=true` (Stash's own marker,
  `GetPerformerImageURL(hasImage=false)`) means no guide and no caption; any
  left from a previous image are removed, and the load listener re-checks,
  so Clear image drops them too;
- the note leaves the picture and joins the caption under the frame:
  dimensions on the left, the trim on the right ("Card trims 24.6% each
  side", "Card trims 4.2% top, 14.9% bottom", "Already 2:3, the card shows
  it all");
- a tall picture gets top and bottom bands around the page card's anchor
  (`object-position: 50% 22%`, 08_misc_mid "The 2:3 the cards crop to");
  checked against that card: 863x1600 in 340x510 cover loses 26.5px top and
  93.8px bottom, 4.2% and 14.9%;
- a band with nothing to mark is `hidden`; a trim that rounds to 0.0% counts
  as 2:3.

`css/08_misc_mid.css`: the label rule goes, band rules for `.is-top` and
`.is-bottom` join the side rules (same scrim, same dashed `--accent-ink`, so
the light-mode ink override still covers them), `[hidden]` bands do not
display, the caption wraps and right-aligns its note.

## Rig

Probe on 9254, `PROBE_LANE=pe-crop`, one prescript (a copy of the shared
`pre-all.js`; re-copied after the overseer rebuilt it at 11:25 and the after
matrix re-run on it, identical geometry). After-build measured through a
lane-local substituting proxy on 127.0.0.1:9784 serving this worktree's JS
and CSS. Its first version (copied from the phone-sheet lane) served
`refract.js` alone as `/plugin/refract/javascript`, which is the whole
manifest's JS concatenated, so the page bundles did not load and the owned
page could not mount; the lane copy now concatenates the manifest's
`javascript:` list the way it already did `css:`. Verified: the served JS
differs from the live one by this commit's hunks only; the served CSS also
lacks the savedfilter-field block the overseer deployed at 11:08, which
touches nothing on this page.

Error count: 1 on every run, before and after, and it is the rig's: the
write guard answers a `configurePlugin` mutation Stash fires on this page
with `{"data":{}}` and Apollo logs the missing field. No other page error,
no rejection. No horizontal overflow anywhere.

## Measurements

Frame and guide rects, `[x, y, w, h]` CSS px, edit mode, theme page (switch
off). "Visible" is the percentage of the file's width and height the stage
paints. Light and dark are identical in geometry; one row each.

| Performer | Shape | Width | Stage | Visible | Before: guide | After: guide | After: caption |
|---|---|---|---|---|---|---|---|
| 1691 1cunningkitten | placeholder 850x1250 | 1440 | 45,92,320,470 | 100 / 99.8 | sides 3.1px, label 112,532,186,21 over the picture | none | none |
| 1691 | placeholder | 900 | 45,69,240,352 | 100 / 99.7 | sides 2.3px, label over the picture | none | none |
| 1691 | placeholder | 390 | 75,27,240,352 | 100 / 99.7 | sides 2.3px, label over the picture | none | none |
| 912 Yoursexwife | tall 863x1600 (0.539) | 1440 | 45,92,320,592 | 100 / 99.7 | two 1px edge lines, "keeps the top", "no crop" | top 320x24.8, bottom 320x88.1 | 863 x 1600 / Card trims 4.2% top, 14.9% bottom |
| 912 | tall | 900 | 45,69,240,443 | 100 / 99.6 | same | top 18.6, bottom 66.0 | same |
| 912 | tall | 390 | 75,27,240,443 | 100 / 99.6 | same | top 18.6, bottom 66.0 | same |
| 45 LoveRachelle2 | wide 1600x1221 (1.31) | 1440 | 45,92,320,245 | 99.8 / 100 | sides 78.6, label over the picture | sides 78.6 | 1600 x 1221 / Card trims 24.6% each side |
| 45 | wide | 900 | 45,69,240,184 | 99.8 / 100 | sides 58.9, label over | sides 58.9 | same |
| 45 | wide | 390 | 75,27,240,184 | 99.8 / 100 | sides 58.9, label over | sides 58.9 | same |
| 1378 Satine Summers | 2:3 800x1200 | 1440 | 45,92,320,479 | 100 / 99.8 | two 1px edge lines, label over | none (all bands hidden) | 800 x 1200 / Already 2:3, the card shows it all |
| 1378 | 2:3 | 900 | 45,69,240,359 | 100 / 99.7 | same | none | same |
| 1378 | 2:3 | 390 | 75,27,240,359 | 100 / 99.7 | same | none | same |

Owned page Edit hand-off, 1440 dark, after: 1691 no guide, no caption; 45
sides 78.6px, "Card trims 24.6% each side". Before on 1691: the same label
over the picture at 112,532,186,21.

Shots: `shots/placeholder-before-after-1440-dark.png`,
`shots/placeholder-before-after-390-light.png`,
`shots/after-1440-dark-placeholder-tall-wide.png`,
`shots/after-390-900-tall-2x3-wide.png`, `shots/view-cards-theme-and-owned.png`.

## The placeholder elsewhere (ledger, intended)

Every other place Refract draws the placeholder paints its whole height;
what sits over the feet is the card's stat pill band, which sits over every
photo's bottom the same way. By design, not changed.

| Surface | Image box | Visible (w / h) | Over the bottom |
|---|---|---|---|
| Theme performer page card, view | 340x510, cover 50% 22% | 98 / 100 | `.stash-perf-stats` 52px, 10.2% |
| Owned performer page photo card | 238x357, cover 50% 0% | 98 / 100 | stats 36px, 10.1% |
| Performer grid (DOM cards; the WebGL grid stood down for this card look) | 271x407, cover 50% 0% | 98 / 100 | stats 42 to 48px, 10 to 12% |
| WebGL grid card (`grid/src/renderer.ts` bakeThumb) | cover, top-anchored, `s = max(w/iw, h/ih)` | a 0.68 image in a 2:3 cell keeps its full height | the strip, as for photos |
| Flip back (theme page) | same 340x510 frame | shows a scene screenshot, never the placeholder | n/a |
| Home rows | same performer-card rules as the grid | no placeholder among the rows' first cards in this library | n/a |

The 2% width is the placeholder art's 850:1250 (0.68) meeting the 2:3
card: 1% off each side.

## Gates

`node --check refract.js` and `bash tools/lint/run.sh refract.js` exit 0;
`08_misc_mid.css` braces 1151 / 1151; no em dashes added; server UI config
holds no preview keys after the runs. Not deployed.
