# phone-new: build log

Branch `phone-new` from `12ea3da`. Code in `4d16590` and `bc87ec2`.

## 1. The problem, measured

Below 900 the top navbar is `display: none` (12_mobile, "No top bar on
mobile"), but React still renders it, so Stash's contextual New link is in
the DOM and unreachable. Before this branch the only door was the sort
sheet: sort button, "Sort and view", Actions, "New <noun>".

What Stash itself does (`MainNavbar.tsx`, stash-fork `0a79b3b7`): `newPath`
is set only when the pathname, trailing slash stripped, is exactly one of
the `userCreatable` menu items: `/scenes`, `/groups`, `/galleries`,
`/performers`, `/studios`, `/tags`. Never `/images` (no create route),
never `/movies`, never `/scenes/123`, never an entity page's tab such as
`/performers/705/scenes`. The link carries `?q=<term>` when the list has a
search term (the create form pre-fills from it).

Two faults in the old code that the new helper fixes:

- `refractRouteAllowsNew` prefix-matched, so `/scenes/123` passed. It only
  did no harm because the live link was also required.
- The sheet looked the link up with `a[href$="/new"]`, which a search term
  defeats: on `/performers?q=anna` the link is `/performers/new?q=anna` and
  the sheet row vanished. Now matched by path; measured on that URL the "+"
  is `/performers/new?q=anna`, label "New performer".

## 2. The dead mirror (`injectMobileNewButton`)

It appended `a.refract-mobile-new` inside `nav.top-nav`, beside the injected
top-nav burger. Measured at 390 on `/performers` (before tree):

- the element existed, computed `display: inline-flex`, rect 0 x 0, because
  its parent `nav.top-nav.navbar` computes `display: none` (the 2026-07-28
  retirement);
- above 900 the default rule `nav.top-nav .refract-mobile-new { display:
  none }` hid it, and nothing re-showed it there;
- it was the second of the two `/performers/new` anchors the before tree
  reported in the nav; after removal there is one (Stash's own).

So it painted nowhere at any width. Removed: the function, its three
registrations (watcher, `stash:location`, boot), its CSS block, its entries
in the default-hidden list and the nav-children `:not()`, and two comments
that pointed at it. `NEW_BUTTON_ROUTES` survives as the list-route bound.

## 3. What was built

`injectListNewButton` (refract.js, beside the old block's place) puts one
`a.refract-list-new` in `.filtered-list-toolbar`, immediately after the
search field in the DOM (or first, if a toolbar has no search field), only
when `refractListNewHref()` returns Stash's live link for the exact current
list path; everywhere else every `.refract-list-new` is removed. It runs
from the consolidated watcher, `stash:location` and boot, sets attributes
only when they differ, and moves only its own node, only when out of place.

- Real link: `href` is Stash's own (with `?q=`), `aria-label` "New
  performer" etc. from the same nouns map the sheet uses (now shared,
  `refractNewNoun`). A plain tap goes through `refractRouterLinkClick`, so
  `refractNavigate` and the router's own history; a modified or middle
  click keeps the browser's new-tab behaviour.
- Look (12_mobile, end of file): 44px circle, the toolbar's in-page control
  material (`--fill-2`, no blur, no shadow) with the primary recipe's accent
  laid over it (`--accent-tint` over `--fill-2`, `--accent-glow` rim,
  `--accent-ink` glyph), pressed and hover at the primary's 0.22 fill. Glyph
  is `PLUS_SVG`, the desktop New's. Focus is 09's global ring, shaped round.
- Desktop: `display: none` outside 900; measured at 1440 on `/performers`
  and `/scenes` every toolbar child's x and width is identical before and
  after.
- Reduced motion: transition computed `0s` under
  `prefers-reduced-motion: reduce` (0.22s without).

### Placement

The ruling says next to search, and it fits: the "+" sits between the
search field and the filter | sort pill, costing 52px (44 + the 8px gap the
search field already keeps). At 390 the search field rests at 148.4 to 170
depending on the sort label, above its 120 floor, and its placeholder ends in
an ellipsis instead of a cut letter. The left end was ruled out: the Filters
edge tab ends 5.8px before the toolbar, and a control there would sit 5.8px
from it.

One case did not fit as-is: the sort toggle is capped at 132, and
120 + 8 + 52 + 44 + 132 = 356 > 345. While the "+" is present the sort group
may shrink into its own ellipsis (floor 56px), so the search field keeps
120. Measured at 390 on `/scenes?sortby=perceptual_similarity` ("Perceptual
Similarity (pHash)"), `last_played_at` and `interactive_speed`: sort 121,
search 120, row exactly 345, overflow 0, one row.

## 4. Toolbar measurements

Probe `tools/measure/probe.js` (copy on port 9271, touch emulation), shared
read-only prescript `pre-all.js`; light runs add a copy that pins
`refract.lightMode` to "1" (the server copy would otherwise overwrite a
seed). Before = `git archive 12ea3da` behind proxy :9296, after = this tree
behind :9295. Toolbar x 22.5 at every width.

Light and dark geometry are identical in every row (84 runs); the table
gives one, the theme columns give the glyph ink measured.

| width | route | before search | after search | "+" x | sort x / w | over | rows |
|---|---|---|---|---|---|---|---|
| 390 (tier 345) | scenes | 200.4 | 148.4 | 178.9 | 274.9 / 92.6 | 0 | 1 |
| 390 | performers | 200.4 | 148.4 | 178.9 | 274.9 / 92.6 | 0 | 1 |
| 390 | studios | 214.1 | 162.1 | 192.6 | 288.6 / 78.9 | 0 | 1 |
| 390 | tags | 214.1 | 162.1 | 192.6 | 288.6 / 78.9 | 0 | 1 |
| 390 | groups | 214.1 | 162.1 | 192.6 | 288.6 / 78.9 | 0 | 1 |
| 390 | galleries | 222.0 | 170.0 | 200.5 | 296.5 / 71 | 0 | 1 |
| 390 | images | 222.0 | 222.0 | none | 296.5 / 71 | 0 | 1 |
| 600 (tier 555) | scenes, performers | 410.4 | 358.4 | 388.9 | 484.9 / 92.6 | 0 | 1 |
| 600 | studios, tags, groups | 424.1 | 372.1 | 402.6 | 498.6 / 78.9 | 0 | 1 |
| 600 | galleries | 432.0 | 380.0 | 410.5 | 506.5 / 71 | 0 | 1 |
| 600 | images | 432.0 | 432.0 | none | 506.5 / 71 | 0 | 1 |
| 820 (tier 775) | scenes, performers | 630.4 | 578.4 | 608.9 | 704.9 / 92.6 | 0 | 1 |
| 820 | studios, tags, groups | 644.1 | 592.1 | 622.6 | 718.6 / 78.9 | 0 | 1 |
| 820 | galleries | 652.0 | 600.0 | 630.5 | 726.5 / 71 | 0 | 1 |
| 820 | images | 652.0 | 652.0 | none | 726.5 / 71 | 0 | 1 |

Every run: "+" 44 x 44, gap to search 8.0, toolbar height 44, document
horizontal overflow 0, page errors 0, exactly one `.refract-list-new`, the
centre of the "+" hit-tests to the "+", the Filters edge tab 5.8px clear of
the toolbar (unchanged), the dock top at 763 (unchanged), filter and sort
x unchanged from before. Glyph ink: dark `rgb(192, 132, 252)`
(`--accent-ink` = `--accent-bright`, purple preset), light
`color(srgb 0.317 0.11 0.505)` (14_light's darkened `--accent-ink`). Rim
`--accent-glow`. Without `!important` on `color` a link rule elsewhere won
and the glyph measured `rgba(255, 255, 255, 0.85)`; fixed before the sweep.

Labels per route: New scene, New performer, New studio, New tag, New group,
New gallery. Accessible name (Chrome AX tree, `/studios`): role link, name
"New studio", description empty (a `title` duplicating the label was
dropped in `bc87ec2`).

## 5. Behaviour

- **Tap, client-side.** Touch tap on the "+" at 390: `/performers` to
  `/performers/new`, a window marker set before the tap survives (no
  reload), Refract's owned create page is mounted (`.roc-page` present,
  `body.refract-owned-create`), the "+" is gone on the create route.
  `/scenes` to `/scenes/new` and `/tags` to `/tags/new` the same way.
- **Route changes, one session, no reload:** `/performers` (New performer)
  -> dock tap `/scenes` (New scene, n 1) -> a scene card `/scenes/139807`
  (n 0, Stash's link absent too) -> back `/scenes` (n 1) -> More tile
  `/images` (n 0, toolbar present) -> dock tap `/tags` (New tag, n 1).
  Never more than one.
- **Not on entity tabs:** `/performers/705/scenes` has a toolbar and no
  Stash New, and no "+". `/scenes/markers`, `/movies`: none.
- **Search focus:** focusing the field still hands it the whole row. Before
  337.0 wide; after, first build 279.0 (the sort floor's `min-width`
  outranked the collapse rule's `max-width: 0`, leaving 50.4px of sort, and
  the "+" rim left a 1.8px sliver). Two rules at (0,5,1) fixed both: after
  337.0, "+" 0.0 wide, opacity 0, pointer-events none.
- **Keyboard:** Tab from the search field lands on the "+"
  (`:focus-visible`, ring 2px solid accent, offset 2), the next Tab on the
  filter button. DOM order is search, "+", filter, sort.
- **Sticky:** scrolled 600px, the toolbar takes `.refract-stuck` at y 12,
  the "+" rides at 178.9, 12 inside the plate and still hit-tests.
- **Filter sheet open:** at 390 the open tab sits at x 261, y 75 under the
  toolbar band and the "+" at 178.9 to 222.9, y 23 to 67: no overlap. At
  600 and 820 the sheet covers the toolbar's left end (search is hidden
  there in both trees) and the "+" leads the uncovered row at 22.5 under
  the sheet with filter and sort, as filter and sort already were before;
  the tab at x 261 touches none of them. Toggling the sheet keeps the "+"
  right after the search field in the DOM.
- **Sort sheet backup:** still lists "New performer" (value
  `/performers/new`) in Actions, dark and light.

## 6. No writes

The prescript swallows every GraphQL mutation; each run recorded exactly one,
the stash-tv plugin's own `ConfigurePlugin` volume state, identical in the
before tree, never a create. No create form was submitted. Entity counts
read through the authproxy before testing and after the last run:
performers 1281, scenes 143535, tags 2083, studios 2450, groups 1,
galleries 6725, both times. Nothing was deployed to the plugin directory.

## 7. Frames (`shots/`)

- `toolbar-<performers|scenes>-<390|600|820>-<dark|light>-<before|after>.png`:
  the top 150px at each width, 24 frames.
- `routes-390-dark-<before|after>.png`: the toolbar band of every list
  route at 390, top to bottom scenes, performers, studios, tags, groups,
  galleries, images.
- `plus-2x-<rest|focus>-<dark|light>.png`: the "+" at device scale 2, at
  rest and with keyboard focus.

## 8. Checks

`node --check refract.js` OK; `bash tools/lint/run.sh` exit 0;
`css/12_mobile.css` braces 279 / 279; no em dashes or emoji in the diff;
no attribution trailers in `git log 12ea3da..phone-new`.
