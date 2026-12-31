# Refract Design System

The governing document for how Refract looks and behaves. Everything else
(`DESIGN_BRIEF_*.md`, the CSS, the design canvases) is downstream of this.

Precedence: this file wins on foundations (colour, type, surface, depth,
motion, modes). A design brief wins on the surface it covers, and when a brief
settles something it gets folded back here. `CLAUDE.md` wins on process
(shipping, deploy, editing traps). Where two disagree and neither is obviously
newer, measured evidence wins over both.

Every number here was read out of the shipped CSS or JS, not invented.
Last brought level with the code at 1.27.0 (2026-12-12). Where this file
says "proposed", the rule describes what is built or recommended but has
not been ruled on; only section 8 and the passages marked "Ruled" are
decisions.

Merging this file: every branch's changes are additive prose, so a wholesale
"take my side" conflict resolution silently discards a lane's thinking - it
happened on 2026-08-30 (dc918cb dropped rule 7.18 while the ancestry showed
the commit that added it). This file merges hunk by hunk or not at all, and a
rule number cited from anywhere else (CLAUDE.md, ledger rows, another lane)
is a stable reference: repair numbering around it, never renumber it.

There is a visual companion: ten artboards covering the thesis, colour, type,
surfaces, depth, motion, the rating tiers, the modes, component law and the
drift ledger. Sources are in `design-system/` as `.dc.html` files plus
`canvas.json`; re-seed with the design canvas helper after editing them, and
run `node design-system/lint.mjs`, which checks the artboards against this
file's own laws. It is a view of this file, not a second source of truth.

---

## 1. The thesis

**A dark room with lit glass in it.**

The library is the only saturated thing on screen. Chrome is transparent,
borrowing colour from whatever is behind it. One accent hue lights the edges.
The theme raises its voice in exactly one circumstance: a rating high enough to
have earned it.

Everything below is that sentence, made specific enough to argue with.

---

## 2. Principles

Nine rules. Each exists to settle an argument that has actually come up.

**P1. The image is the subject.** Chrome never out-saturates content. If a
control is more colourful than the thumbnail next to it, the control is wrong.
The studio eyebrow being the most saturated element in the scene panel is the
canonical failure.

**P2. One accent, one hue, never assumed.** Eight presets ship, plus a custom
CSS override. Nothing may depend on orange. Any design that reads correctly
only in one hue is broken in seven others.

**P3. Emphasis is earned, not applied.** Visual intensity is a function of
data. A card glows because it is rated 9.8, not because glowing looks good.
Decoration that does not encode something is noise, and Refract already has
enough surface area to be noisy on.

**P4. Restyle, never reimplement.** Stash owns behaviour and state. Refract
owns presentation. Refract may move a control with CSS, wrap it, or paint a
proxy in front of it, but the click reaches Stash's own element and Stash keeps
its state. The moment Refract owns a piece of state, it owns every bug in it
forever.

Ruled 2026-09-06, at the 1.24 rollback: **no DOM patching for new
surfaces.** Every 1.24 incident was a DOM-shape fault against roughly 1,250
selector dependencies, so a surface Refract redesigns from now on is drawn
by its own bundle through Stash's component override
(`PluginApi.patch.instead`): the entity pages, the home page, the list
grids (drawn on a canvas, "no nodes"), the New and Edit performer pages
and the tagger. P4 still holds at the data. Stash keeps the toolbar,
filter, paging and selection around an owned grid; the owned pages read
and write through Stash's GraphQL, borrow Stash's own components where it
has them (7.23), and leave anything they do not draw to Stash. Where
Refract does hold state (the Edit page's unsaved sheet, the top bar's
order), it says so in the section that owns it and writes back only what
the user changed.

**P5. Degrade in tiers, not cliffs.** Every effect must have a defined
behaviour in four conditions: dark, lite, `prefers-reduced-motion`,
`prefers-reduced-transparency`. "It disappears" is a valid answer. "Nobody
checked" is not.

**P6. Reachable beats visible.** Moving a control behind a disclosure is a
legitimate design decision. Losing it is not. Nothing Stash could do before a
redesign may become impossible after it.

Ruled 2026-09-06, at the 1.24 rollback: **nothing Stash shows may be hidden
by default without a switch.** A redesign may close something behind a
disclosure only if the user can turn the disclosure off; closed by default
with no switch is lost. A disclosure that states its value while closed and
changes only how the value is reached (the rating chip, 6.24) is not
hiding. The audit is `docs/briefs/regressions/HIDDEN_INVENTORY.md`.

**P7. Space goes to density.** Nothing dense may sit behind an inner scrollbar
while whitespace goes unused in the same column. 34 tag chips crushed into 98px
above 46.5px of dead space is the canonical failure.

**P8. Give people the means; never claim knowledge the theme does not have.**
Refract cannot tell which image is safe for work, which performer is a
duplicate, or what a user meant. So it does not guess. It makes the parts
configurable and lets the user express the intent. This answers a whole class
of feature requests without the theme ever being wrong.

**P9. Measure the live page. Reading the CSS does not tell you what it does.**
Refract restyles Stash's DOM through a deep stack of existing rules, so a
change can be correct in the source and do nothing on screen. Use the harness
(section 10.1). Four separate "obvious" causes of the Chrome scroll problem
(blur, box-shadow, animation, filter) were each ruled out by A/B, and the real
cost turned out to be style recalculation. Intuition about this codebase has a
poor track record.

---

## 3. Foundations

### 3.1 Colour

Authored in `css/01_tokens.css` on `body.stash-liquid-glass`.

**Neutrals**

| Token | Value | Job |
|---|---|---|
| `--bg-0` | `#0a0a0a` | page floor, gradient bottom |
| `--bg-1` | `#111` | gradient top, html backstop |
| `--text` | `rgba(255,255,255,0.92)` | primary |
| `--text-muted` | `rgba(255,255,255,0.55)` | secondary |

The page is not flat `--bg-0`. It is a fixed three-layer field: a soft white
radial from top-left, a faint accent radial from the right, over a vertical
`--bg-1` to `--bg-0` ramp, with `background-attachment: fixed` so it does not
scroll with content. `<html>` is separately pinned to `--bg-1` because iOS
Safari exposes it under the URL bar and on rubber-band overscroll.

Accent flavour goes on titles, not on secondary text.

**Accent**

Four authored tokens, two derived:

```
--accent        #f97316    solid fills, borders
--accent-bright #fb923c    hover, link hover, brighter rim
--accent-light  #ffd4b0    text on accent, high-key detail
--accent-rgb    249,115,22 the one that matters
--accent-glow   rgba(var(--accent-rgb), 0.28)   derived
--accent-tint   rgba(var(--accent-rgb), 0.12)   derived
--accent-ink    the accent when it is INK                  derived
```

`--accent-ink` exists so a rule says which job the accent is doing. It
resolves to `--accent-bright`, which measures 6.60 to 11.92:1 on the modal
card fill across the eight accents. Use it wherever the accent is the ink;
keep `--accent` and `--accent-bright` for fills, rims and marks, where the
contrast bar does not apply.

Presets swap the four on `body.stash-liquid-glass.refract-<name>`: blue, pink,
red, yellow, purple, green, teal. Everything else resolves through them.

**Rules**

1. Never write a raw accent hex outside the preset block. Use
   `rgba(var(--accent-rgb), N)` so custom-CSS overrides keep working.
2. The tier palette (section 4) is the only second colour system permitted. It
   is allowed to override the accent, because it is encoding data.
3. Semantic colour is Bootstrap's and stays Bootstrap's, with one ruled
   exception (2026-08-30): **danger is ours.** Destructive state had
   converged on Tailwind red de facto, so it is tokenized as the accent
   pattern: `--danger` `#ef4444`, `--danger-bright` `#f87171` (ink on danger
   tints), `--danger-light` `#fca5a5` (ink on strong fills), `--danger-rgb`
   `239, 68, 68`. It deliberately shares a base with the refract-red accent
   preset; in that preset, danger reads as emphasis, which is accepted.
   Success and warning remain Bootstrap's until ruled.
4. **White is not ink; `--fg-rgb` is.** Text colour derivations are written
   `rgba(var(--fg-rgb), A)`, where the token is `255, 255, 255`. A
   hand-written white is a text colour nothing can re-point; a channel
   token moves every derivation at once. (Ruled 2026-08-30.)

   Text stands on one of two grounds:

   - **A panel or the page**: ink is `rgba(var(--fg-rgb), A)`.
   - **Artwork** (a thumbnail, a wall tile, a photograph): not a theme
     ground at all. Text on imagery keeps its own white ink plus a dark
     text-shadow, and is never swept onto the token, because its ground is
     the picture. **The tell is the shadow**: text on a photograph needs
     one, text on a panel never wants one.

   And the reason sweeps are scoped by hand: a grep-driven sweep cannot
   tell a white on a panel from a white on a photograph, and moves both.
   Classify each white against its actual ground; never sweep ink as a
   batch.
5. **Each accent token has one job, and a rule picks the token by its
   job.** `--accent-ink` is the accent as INK: text, links and small glyphs
   that must clear a reading floor. `--accent-light` is the high-key TEXT
   shade: text on an accent fill, and the ink lift on a hovered control.
   `--accent` and `--accent-bright` are fills, rims and marks. Two tokens
   can resolve to the same colour (`--accent-ink` is `--accent-bright`
   today) and still be different tokens, because a rule names the role,
   not the value. The check for any accent used as text is a contrast
   number, not a look.
6. **A token's fallback cannot know its consumer's ground; a concrete rule
   can.** When a token needs a pre-support fallback, the only honest value
   is another token, because the token serves every surface at once. A
   rule on ONE known surface may instead bake the resolved value of the
   thing it falls back from, byte-identical where supported, so old
   browsers get the same pixels rather than merely legible ones. The
   two-line token fallback is the floor; baking is available wherever the
   ground is known. A baked literal derived from a token carries a comment
   saying to recompute it if that token ever moves.

   The corollary: **a rule cannot have both the token's identity and its
   own ground-correct fallback.** The parse-time double declaration only
   works when the later value is INVALID on the old engine, and a token
   with its own built-in fallback is always valid, so a baked literal
   declared before `var(--token)` is dead on every browser. A rule picks
   one: the token, accepting the token's ground-blind fallback, or its own
   baked pair. On a known surface, pick the ground and keep the recompute
   comment; the token is for surfaces the theme does not know.

### 3.2 Surfaces

The canonical glass recipe, five properties, in this order:

```css
background: var(--glass-bg);
border: 1px solid var(--glass-border);
border-radius: var(--radius);
box-shadow: var(--shadow-lg);          /* --shadow-navbar for the navbar */
backdrop-filter: var(--glass-blur);
```

Two fills: `--glass-bg` at 0.06 alpha for floating chrome, `--glass-bg-strong`
at 0.10 for panels that hold reading content. Two rims: `--glass-border` at
0.12, `--glass-border-bright` at 0.22 for hover and focus.

**Below the glass fills sits the fill ramp** (tokenized 2026-08-28 from the
measured background histogram): `--fill-1` 0.03 (hairline tint: rows, wells),
`--fill-2` 0.04 (resting fill: inputs, tiles), `--fill-3` 0.05 (raised fill:
chips, list items), `--fill-4` 0.08 (hover and active).

The glass fills are a separate vocabulary from the ramp: never alias 0.06 to
`--glass-bg` or 0.10 to `--glass-bg-strong`.

**Near-opaque overlays use the surface family**: `rgba(var(--surface-rgb), A)`
with `--surface-rgb: 20, 20, 24` (popovers, menus, floating overlay chrome;
the alpha stays per use), and `--surface-solid` (`rgba(11,11,11,0.94)`) for
the modal, which is exactly neutral on purpose (6.14). Two sanctioned surface
colours, no third.

**Two channel tokens sit beside the surface family**, following the
channels-not-colours pattern `--fg-rgb` set. `--bg-0-rgb` (`10, 10, 10`) is
the page floor as channels, for consumers that compose it with their own
alpha. **`--scrim-rgb`** (`20, 20, 24`) is the dark film for things sitting
on imagery (the duration pill, carousel chevrons, lite's two card pills):
artwork's surface counterpart to its own white ink (3.1 rule 4). It shares
its value with `--surface-rgb` today and is still a separate token, because
a film over a picture answers to the picture and a surface answers to the
theme. **Grounds under IMAGES need an eyeball, not just probes**: an image
can vanish against its ground while every text probe passes (the logo plate
defect class). The scene lane's icon pass added the small-glyph corollary:
a glyph can measure perfectly and still read wrong when a feature gap lands
under about a pixel at render size (an info-i's dot antialiasing into its
stem at 13px, resolving at 15px with a 1.2px gap). Sub-pixel feature
separation is an eyeball check at final render size, never a geometry
calculation.

**Blur is a fixed ladder, not a free parameter.** Nine live expressions: five
plain rungs (`xs` 6px, `sm` 10px, `md` 14px, `xl` 24px, `2xl` 32px) and four
saturating variants at `saturate(140%)`. On Windows Chromium every distinct
`backdrop-filter` expression compiles its own HLSL shader; the ladder has been
consolidated twice for exactly that reason (22 expressions originally, 11 at
the first pass, 9 since 2026-08-28, when the `lg` 20px rung folded into `xl`
because a 4px delta at that magnitude is imperceptible behind glass).
`--glass-blur-lg`, `--glass-blur-lg-sat` and the legacy `--glass-blur` stay
defined as aliases of the xl values so users' custom CSS keeps working; new
code uses the xl names.

Rule: **never invent a new `backdrop-filter` expression.** Pick a rung. If none
fits, the design is asking for something the ladder should have, and the ladder
gains one new rung, once, in the token file.

**Glass surfaces stack, and the stacking is not intuitive.** A translucent
panel over the page is already a composite. Painting another background or blur
on a child of it reads as a *lighter band*, not a match. To occlude something
inside a glass panel without a visible seam, use an opaque composite of the
same formula (`--bg-1` plus one `--glass-bg-strong`), or go fully transparent
with `position: static`.

Under `prefers-reduced-transparency: reduce`, the two fills go opaque
(`rgba(28,28,30,0.95)` and `rgba(36,36,40,0.97)`) and blur is dropped from the
named surface classes.

### 3.3 Depth

Six graduated shadows plus two composites:

```
--shadow-xs   0 1px 4px  rgba(0,0,0,0.35)
--shadow-sm   0 2px 10px rgba(0,0,0,0.25)
--shadow-md   0 4px 24px rgba(0,0,0,0.25)
--shadow-lg   0 8px 26px rgba(0,0,0,0.32)
--shadow-xl   0 12px 40px rgba(0,0,0,0.55)
--shadow-2xl  0 24px 60px rgba(0,0,0,0.55)
--shadow-inset-track   carved groove: dark dent plus bright top rim
--shadow-navbar        depth drop, hairline, inner highlight, two accent halos
```

Rule: **shadows come from tokens.** A retune of the ladder reaches every
consumer at once. A hand-written `box-shadow` is a shadow the ladder cannot
reach, and there is no way to find it except by looking.

Composites needing an accent halo compose `var(--shadow-X)` with inline accent
layers rather than being written from scratch. `--shadow-navbar` deliberately
uses a tight halo (18px and 40px) rather than a wide one, because the wide
layer was asymmetrically clipped by the main wrapper's `overflow-x`.

**No per-element `filter: drop-shadow`.** Stacked drop-shadows were measured as
the largest per-frame paint cost in the scene panel and were removed. Use
`box-shadow`.

### 3.4 Radius

Three tokens: `--radius` 16px (surfaces, cards, navbar), `--radius-sm` 12px
(controls, chips, inner elements), `--radius-pill` 9999px (pills, counters,
round buttons). Circles use `50%`.

That is the whole vocabulary, with one computed exception: **nested radii are
concentric.** Inner radius = outer radius minus the gap between the two edges.
A 12px container with 3px padding needs 9px inside; equal nested radii read as
untidy. A concentric radius is computed, not chosen, must carry a comment
stating its derivation (`/* 12px container minus 3px padding */`), and is
exempt from the three-token vocabulary.

Everything else literal (`2px`, `3px`, `6px`, `8px`, `10px`, hand-written
`999px`) is drift (section 9).

### 3.5 Type

**Albert Sans Variable**, self-hosted, one file covering weights 100 to 900
plus an italic companion. Loaded absolutely from
`/plugin/refract/assets/fonts/AlbertSans-Variable.woff2` with
`font-display: block`.

The `/assets/` segment is added by Stash via the `ui.assets./: .` mapping in
`refract.yml`. A relative path, or a path without `/assets/`, **fails
silently** and falls back to system-ui, which looks close enough that v1.10.2
shipped broken. Verify in DevTools Network: 200, not 404.

The font is forced onto everything except `code`, `pre`, `kbd`, `samp`.

**The scale.** Root is 14px.

| Token | rem | px | Job |
|---|---|---|---|
| `--fs-xs` | 0.72 | 10.08 | counters, overlay metadata |
| `--fs-sm` | 0.8 | 11.2 | pills, chips, badges |
| `--fs-base` | 0.875 | 12.25 | controls: buttons, tabs, inputs |
| `--fs-md` | 0.92 | 12.88 | card titles, dense headings |
| `--fs-body` | 1.0 | 14 | body copy, detail values |
| `--fs-lg` | 1.25 | 17.5 | sub-headings |
| `--fs-xl` | 1.5 | 21 | panel and section titles |
| `--fs-2xl` | 2.0 | 28 | page title |

**Text size** (issue #1, 2026-11-30). Settings > Interface > Text size:
Standard, Larger and Largest. Standard sets no class and changes nothing.
Larger and Largest put `refract-text-lg` or `refract-text-xl` on the body,
which sets `--text-scale` to 1.125 or 1.25 and redefines each rung above as
its rem value times the scale, and the body's own size with it. The root
stays 14px, so every box, gap and padding written in rem keeps its size:
the setting scales text, not the page, and it works because almost all of
the theme's text is on the ladder. Three rules follow from it (proposed:
they describe how the shipped setting works and have not been ruled on):

- **A new size is a rung, or it does not scale.** A literal that must
  scale is written `calc(<size> * var(--text-scale, 1))`. The fallback is
  required: the property is undefined at Standard, and a `var()` with no
  fallback would drop the whole declaration (7.13).
- **Card faces keep the standard ladder.** The canvas grids draw each
  card's text to fit the card and match the DOM card to the hundredth of a
  pixel, so inside every card box, every canvas wrap and
  `.refract-type-std` (the grid's caption probe) the rungs and the scale
  are put back, and the outermost card box divides the body's scale back
  out of the size it inherits.
- **At the larger sizes a value wraps rather than ellipsising.** The
  performer read-out tiles wrap inside their tile, and the card
  customiser's strip stacks its two groups, so no value is cut off. A new
  surface that clips text to one line should be looked at in Largest
  (a proposed check, in 10.3).

**Rules**

1. Reach for a step. Do not invent another. The scale exists because the
   performer header once rendered twelve distinct sizes, three of which sat
   within half a pixel of each other while claiming to be different levels.
   When a step is genuinely missing, check whether the ladder already has a
   dead rung before adding one: `--fs-lg` and `--fs-xl` had ZERO consumers
   theme-wide while 14 literal sizes sat above `--fs-body`, none of them at
   17.5 or 28px, so the 21px the scene panel needed was met by retuning
   `--fs-xl` and moving the old 28px to `--fs-2xl` rather than by adding an
   eighth name beside two nobody used. Retuning a token nothing references
   changes nothing on screen; adding one grows the vocabulary forever.
2. **A surface gets six or seven size/weight pairs, not twenty.** The scene
   detail panel measured 20 pairs in a 338px column, with 10.08px doing six
   different jobs across three weights. When one size carries 119 elements it
   has stopped being a level in a hierarchy and become the default. That is the
   diagnostic: if a size is doing more than two jobs, the surface has no
   hierarchy.
3. Hierarchy is size *and* weight *and* colour together. Muted text at the same
   size is a level. Three weights at the same size is not.
4. **A fixed set of controls in a fixed-width container overrides the job
   column.** The table puts tabs at `--fs-base`, and the scene panel's six
   tab labels do not fit 338px at 12.25px: 366px against 338, and 354 even
   with the padding at its floor. They sit at `--fs-sm`. This is the one
   sanctioned reason to take a control below its row in the table, it is
   settled by measurement rather than taste, and it does not generalise to
   controls that can wrap or scroll.
5. **Centre on cap height, and let descenders hang.** `getBoundingClientRect`
   returns the line box, which reserves descender space whether or not the
   string has a descender, so a box-centred label without one reads high.
   Albert Sans at 11px measures ascent 10, descent 3, cap 8, and that asymmetry
   is the entire cause. Tab labels that measured +0.5px off by the box model
   were 1.5px high in rendered pixels. For vertical rhythm, screenshot and scan
   the ink rows inside the DOM box; compare cap-height centre against box
   centre, never ink centre between two different words.

### 3.6 Layout

- Page gutter is **12px** left and right on `.main.container-fluid`, matching
  the floating navbar's inset so the gutter reads flush.
- Top padding is 2.5rem. Stash reserves roughly 60px for its own fixed navbar;
  Refract's floats 4px lower, so it needs a little more breathing room.
- Scene and image pages get `padding: 1.5rem 0 0 0` instead, because the row
  supplies its own 20px on the sides and bottom.
- Bootstrap's `-15px` row margins are zeroed on the top-level row so
  detail-page content respects the 12px gutter.
- **Inset with padding, never margin, on `width:100%` border-box containers.**
  A right margin pushes past 100%, does nothing visible, and can cause
  horizontal-overflow flashes on load. `padding-right` shrinks the flex content
  area so `justify-content: flex-end` actually insets.
- The scene detail panel is `clamp(385px, 22.5vw, 405px)`, giving 338px of
  content at 1600 and 358px at 1920 and above. It does not grow. Below 1200px
  it stacks under the player at full width, so every panel design must also
  work at 700 to 1200px wide and short.
- Card width is computed in JS (`useCardWidth`), and scene cards are direct
  flex children of `.row.justify-content-center` with no `col-` wrapper. There
  is no static value for a card's right edge. Align siblings with a one-off
  inset variable, not by deriving `--bs-gutter-x`.

Navbar controls scale with viewport: `--nav-btn-size` steps 2.4rem, then
2.7rem at 1441px, 3rem at 1921px, 3.4rem at 2561px, with icon size and gap
following. The defaults are tuned for a 13 to 15 inch laptop at 100% scaling.
The top bar (6.3) reads the same steps; its icons are 22px, then 25, 28 and
31px, in whole pixels so icon and button keep one proportion at every width.

**The gap scale** (tokenized 2026-08-28 from the measured histogram):
`--gap-2xs` 0.25rem (glyph-adjacent), `--gap-xs` 0.3 (inside a chip),
`--gap-sm` 0.4 (control clusters), `--gap-md` 0.5 (the default between
items), `--gap-lg` 0.75 (between groups), `--gap-xl` 1rem (between sections).
New `gap` declarations pick a step. Pixel glyph gaps (2/4/5px icon spacing)
stay literal, and **padding and margins are not yet in scope**: they are a
far larger surface where consolidation moves layout, so they remain on the
drift ledger for a measured pass. Until then, padding matches the
neighbouring cluster.

### 3.7 Motion

Tokenized 2026-08-28 in `01_tokens.css`, from the measured de-facto scale
(0.15s appeared 373 times as a literal before this):

| Token | Value | Job |
|---|---|---|
| `--dur-instant` | 0.12s | instant feedback: press, check |
| `--dur-fast` | 0.15s | the default: hover, colour, opacity, border |
| `--dur-move` | 0.18s | transforms, small movement |
| `--dur-enter` | 0.22s | panel and popover entrances |
| `--dur-settle` | 0.3s | multi-property settles, reveals |
| `--dur-slow` | 0.4s | large surfaces: drawer, flip, modal |

Easing: plain `ease` for state change (the majority). `--ease-glide`
(`cubic-bezier(0.4, 0, 0.2, 1)`) for movement with a defined start and end.
`--ease-spring` (`0.34, 1.2, 0.64, 1`) and `--ease-spring-hard`
(`0.34, 1.56, 0.64, 1`) for entrances that should feel physical. Overshoot is
for things arriving, never for things leaving.

New motion picks a token. `multiview-player.css` keeps literals deliberately:
it loads in multiview's context, where the tokens may not resolve.

**Card tilt** is the signature interaction and its constants are fixed:
12 degrees maximum, 1.04 scale, 800px perspective, 400ms reset, 0.18 maximum
glare alpha, `cubic-bezier(.03,.98,.52,.99)`.

Hover lift is `translateY(-2px)`. It is small on purpose. Cards in a grid that
jump are cards that make a grid feel unstable.

**Rules (motion)**

1. **Never toggle a document-wide effect on scroll.** `scroll-perf` toggled a
   body class to strip `backdrop-filter` while scrolling; on Chromium D3D11
   this mass-rebuilt hundreds of GPU layers and froze the home page. Removed in
   v1.13.17 and not coming back. The only surviving mid-motion strip is the
   scoped per-carousel `.refract-slick-animating` one, Gecko and WebKit only,
   for the roughly 500ms of a slide.
2. Motion that repeats forever must be tied to data (the tier animations) or be
   removable (lite mode). Ambient animation on undifferentiated chrome is noise
   that never stops.
3. `prefers-reduced-motion: reduce` strips animation and keeps colour. It is
   handled in 13 places today; a new animated element adds a 14th.

### 3.8 Elevation (proposed scale)

There is no z-index system today; the drift ledger (section 9) documents the
mess. This is the proposed band map, drawn from what the shipped values
actually mean. New code picks from a band; existing values migrate
opportunistically, file by file, never in a sweep.

| Band | Range | What lives here |
|---|---|---|
| Content | 0 to 9 | in-flow layering inside a component |
| Card tiers | 20 to 70 | the tier rank ladder (section 4), fixed |
| Floating chrome | 90 to 120 | mobile scrim 99, mobile dock 110, sticky bars |
| Page overlays | 400 | floating pagination |
| Bootstrap layer | 1050 to 1100 | modals, dropdowns, popovers (Bootstrap's own values) |
| Topmost | 9999 to 10000 | lightbox chrome, drag ghosts, absolute-last-resort |

The cross-file singletons are named tokens (2026-08-28): `--z-scrim` 99,
`--z-dock` 110, `--z-pager` 400, `--z-overlay` 1060 (above Bootstrap's modal),
`--z-lightbox` 1100, `--z-top` 9999. In-component stacking (0 to 9) and the
tier ladder stay literal by design; Bootstrap's own 1050 is theirs.

Two standing rules already earned by bugs: the tier ladder must stay isolated
inside its grid row (its 20 to 70 would otherwise fight the pagination's 400
through a transformed ancestor), and tier cards get no `isolation` or
`will-change`, because promoting each card to its own compositor layer makes
Chrome sometimes paint them out of z-order.

### 3.9 Contrast

The floors, checked as numbers per 10.1:

| Role | Floor | Applies to |
|---|---|---|
| Reading text | 4.5:1 | body copy, values, any text that is the sole carrier of its information |
| Secondary text | 3:1 | muted labels, dates, captions doing support work |
| Non-text state | 3:1 | focus rings, active indicators, borders that encode state |

Contrast is measured against the element's ACTUAL rendered ground, never the
surface it nominally sits on. The performer band's "white panel" measures
210,187,174 under its translucent veil over a portrait, which turns
`--danger`'s passing 3.76:1 into a failing 2.04:1; arithmetic against the
nominal panel passes things the screen fails.

All eight accents, every time. Quieter than the floor is possible, but only as
a **listed exemption in the drift ledger with its reason**, so that
subordination is a decision someone made and dated, never an accident nobody
measured.

---

## 4. The rating tier system

Refract's one loud idea, and the reason P3 exists.

How loud a card is comes from two settings in the card customiser. They
were one setting, "Card rating style" (Minimal, Extravagant, Playing card),
until 2026-08-18; that bundled two independent axes, so it was split and
its stored value migrates at boot.

- **Rating flourish**, the treatment, on scene and performer cards both:
  - **Extravagant** (default): the six-tier collectible frame below.
  - **Minimal**: an accent halo on the rating banner whose brightness
    scales with the score. The rating is informational, not the
    centrepiece.
- **Performer card style**, the layout:
  - **Refract** (default): the playing card (6.2). Name banner on top with
    a gender glyph sitting to its left like a type symbol, neon stat strip
    over the image at the bottom.
  - **Classic**: Stash's own performer card layout, restyled.

Scene cards have their own **Scene card style**: Refract (default) hides
the description block so the grid stays even whether or not a scene has
one; Classic keeps Stash's description, file path and details. The two
card types have always had independent layouts, and merging the settings
would lose combinations.

The defaults were Classic and Minimal until the split. On a fresh install
that hid the whole card back and every control gated on the Refract
layout, so the defaults moved; a stored value is kept.

**The tiers**

| Tier | Rating | `--tier-color` | Treatment |
|---|---|---|---|
| Bronze | 5.0 to 6.4 | `215,148,92` | quiet breathing glow |
| Silver | 6.5 to 7.4 | `192,196,204` | breathing plus slow sheen sweep |
| Gold | 7.5 to 8.4 | `230,185,78` | faster breathing, sheen, warm inset |
| Diamond | 8.5 to 9.4 | `165,223,219` | breathing plus sparkle particles |
| Legendary | 9.5 to 9.9 | `244,114,182` with `96,165,250` and `192,132,252` | dual-colour neon tube, subtle float |
| Perfect | 10.0 | `255,255,255` core | white-hot core, rotating rainbow halo, hue-cycling text, ribbon, float |

Every tier also carries `--tier-color-bright` for rims and cores. Consumers
write `rgba(var(--tier-color), N)` and never a literal.

**Rules**

1. **The floor is 5.0 and it is deliberate.** Below 5, a card is default glass.
   Do not "fix" this. If everything is a collectible, nothing is.
2. Tiers stack in z-order by rank (bronze 20 through perfect 70) so a higher
   tier's halo is never clipped by a lower-ranked neighbour.
3. Escalation is monotonic. Each tier adds to the one below rather than
   swapping to a different idea, so a user can rank two cards by looking at
   them.
4. Tier colour is data. It is the one palette allowed to override the accent.
5. Performer cards are tiered exactly once, at init, from the rating read off
   the native banner, because the Ascension plugin deletes that banner on a
   300ms timer. Anything that changes a performer tier later must call
   `applyCardTier` directly rather than waiting for the observer.

---

## 5. Modes and the body-class contract

Everything Refract does is gated by a class on `<body>`. There is no other
switch.

| Class | Meaning |
|---|---|
| `stash-liquid-glass` | the theme is on. Every selector starts here. |
| `refract-<hue>` | accent preset: blue, pink, red, yellow, purple, green, teal |
| `refract-lite` | performance mode |
| `refract-flourish-tiers` | Rating flourish: Extravagant (the default; Minimal is its absence) |
| `refract-minimal-cards` | Scene card style: Refract (the default; Classic is its absence) |
| `refract-perf-layout-card` | Performer card style: Refract, the playing card (the default) |
| `refract-rating-system-stars` | Stash is set to STARS, not DECIMAL |
| `refract-sc-*`, `refract-pc-*`, `refract-im-*` | per-element card visibility, from `CARD_ELEMS` |
| `refract-text-lg`, `refract-text-xl` | Text size Larger or Largest (3.5) |
| `refract-hide-fav-hearts` | Favourite hearts: Hidden (6.1) |
| `refract-hide-ascension-history` | Ascension's match history hidden on the performer page (6.20) |
| `refract-cp-stash-tiles` | the card picture tiles are placed on Stash's own performer page (6.27) |
| `stash-route-<path>` | the current route |

Two classes sit on `<html>` instead, because they must hold before the body
exists or over everything in it: `refract-tb-pending` hides Stash's navbar
buttons until the top bar draws (6.3), and `refract-cp-open` locks the
page's scroll while the card picture sheet is open (6.27).

**Rules**

1. **Lite is orthogonal to accent.** Eight accents, and lite doubles them to
   sixteen combinations. Nothing may assume a combination.
2. **Load order is the arbitration mechanism.** `refract.yml` lists
   `01_tokens` first, then `02` through `13_plugins`, then `18_entity_pages`,
   `16_playing_card` and `17_scroll_perf`, and `15_lite` last of the theme's
   own sheets. The numbering does not match the order, so read the manifest,
   not the filenames. Lite is the final word on performance over the theme
   sheets and strips effects with `!important`.

   Every bundle's built stylesheet (`pages`, `grid`, `pages-scene` through
   `pages-cardpics`, in the manifest's order) loads AFTER `15_lite`. So
   `15_lite` does not get the last word on a bundle's surface: a bundle
   that must go quiet in lite says so in its own sheet
   (`body.refract-lite ...`), and the top bar, whose shadow root no page
   sheet reaches, mirrors the class on its host as `:host(.lite)`. The
   canvas grids have no stylesheet to obey, so they read the class: in lite
   each stops its frame loop and draws only when something changed, and
   the performer cards' hearts and shimmer hold one pose with the tier
   float off, as `15_lite` does on DOM cards (2026-12-06; on the home page
   that took 108 draws a second at rest to none).

   `17_scroll_perf.css` is a legacy filename. The document-wide mechanism it
   was named for is gone; all that remains in it is the scoped carousel
   mid-slide strip.
3. **Route classes are added by JS at boot, so they do not exist on first
   paint.** Anything gated on one will flash. If an element is flash-prone,
   hide it with an unscoped rule as well.
4. Visibility toggles double their gate class for specificity. The country gate
   triples it, because playing-card's country-with-rank rule ties a double.
5. Retired setting keys migrate or purge at boot. Do not leave a dead key
   reading from localStorage.
6. **The pages Refract draws are switched in JS, not by a class**
   (proposed; it describes what is built). Each
   owned page and list, the top bar and the Edit page has a setting that
   decides whether its bundle draws it ("Pages and lists Refract draws",
   and "Edit opens" for the Edit page; the scene page and the tagger
   register their patches only while switched on, 7.25). Turned off, the
   bundle steps aside and Stash's own component renders under the theme's
   CSS, so every surface a bundle owns also has a CSS-only fallback that
   must still read correctly. A bundle that meets something it cannot draw
   falls back the same way by itself.

**What lite actually does.** Kills `backdrop-filter` everywhere, hover glow
halos, active-route icon glow, focused-chip glow, and the 3D tilt with its
glare overlay. Pins every formerly-translucent floating surface to an opaque
dark, because 0.06 alpha without blur reads as a film over scrolling content.
Keeps animations, transitions, base shadows, carousel clones, and cheap state
indicators such as border and colour shifts.

Lite is not "the theme with the fun removed". It is the theme on a machine that
cannot composite. Anything that becomes unreadable in lite is a bug, not a
trade-off.

---

## 6. Component law

### 6.1 Cards

The image is the card. Text overlays it or sits in a chin below it, never
beside it. Metadata is glass pills, not rows. Hover does three things and only
three: lift 2px, warm the rim, tilt if enabled. The rating banner is a
five-point star in STARS mode and a squircle pill in DECIMAL, auto-detected, no
setting. A card in a grid never scrolls internally.

Per-element visibility comes from the `CARD_ELEMS` table: every hideable part
of a card has a `refract-sc-*` / `refract-pc-*` body class, and the keys, the
classes and the settings chips all derive from that one table. A new card
element that should be hideable joins the table; it does not get a bespoke
toggle.

An element may ship OFF (ruled 2026-09-02, the Ascended score being the
first). Its roster chip is then its only control, and that is sufficient
rather than a compromise: a hit target cannot exist for something the card
does not draw, which is already true of Tag count on a scene with no tags
and Country on a performer with none. The element's default belongs in the
table beside it, so an absent stored value is no longer the same statement
as one set off, and a look that lists only what it HIDES cannot express a
default-off element at all. That last clause is the trap: "absent means
shown" was encoded in four separate readers on the preset path alone,
with a fifth reading the stored value on its own axis - each locally
correct and invisible to the others, and missing one is silent: a look
switches the element on, or two looks collapse to one signature. 7.20's law about the
selector you are reading has a JS twin, and the cure is the same: one
reader, here one helper, owns the question.

**Most cards are drawn twice.** The list grids (performers, scenes,
studios, tags, groups, galleries, images, and the home rows) are drawn on
a canvas by the grid bundles, which bake each card from the same rules the
DOM card follows; the canvases shipped only once they drew everything the
DOM card draws (the user's condition, 2026-09-08). Stash's DOM cards remain
wherever a grid is switched off, inside Stash's own pages and in plugins.
So a card change is made twice, in the CSS and in the canvas renderer, and
measured on both (a proposed working rule).

**Favourite hearts** (issue #5, 2026-11-30): Settings > Interface > Card
customiser > Both cards, Shown (default) or Hidden. Hidden sets
`refract-hide-fav-hearts`, which removes every heart drawn on a card (the
particles, the favourite halo, Stash's heart buttons and those over the
canvas grids, the playing-card back's heart, and the hearts the canvases
draw). The favourite itself is untouched and stays settable on the
entity's own page.

**Image card title** (forum #239, his call 2026-12-12): Settings >
Interface > Card customiser, the "Image card" group under the tab's own
card, Shown (default) or Hidden. Most images have no title, so what it
hides is the file name Stash prints in its place. It is a `CARD_ELEMS` row
(`refract.imHideTitle`, group `image`, class `refract-im-hide-title`), so
it syncs and resets with every other card setting; the image card has no
tab on the stage, so the strip carries its one control (the placement is
proposed). Hidden, the title row and its margin go on Stash's cards and on
the canvas lists alike, and both cards come out the same height (269.2 to
249.6px on a desktop, measured).

**Scene code** (forum #237, built 2026-12-10, shipped on his word
2026-12-12): a scene card item in the customiser, off by default because
most libraries have no codes. It is a `CARD_ELEMS` row
(`refract.scHideCode`, `defaultHidden`) with a place of its own
(`refract.scCodeSide`): before the title (the default, a proposed pick),
a step dimmer, with the title shortening and the code not; as a pill at
the left end of the counts, drawn like the duration pill, which shortens
before it reaches the performer circles and is not drawn at all when it
cannot show a letter and the ellipsis; or in the title's place. A scene
with no code draws nothing extra. The Classic DOM card, the canvas scene
grid and the home rows place it the same way; the canvas arithmetic lives
in `grid-scenes/src/scenecode.ts`, shared by both canvases.

**Every counter in a card's footer row is the same chip** (forum #216,
2026-11-29): 24px tall, 11.19px icons and 11.2px/600 numbers in
`--accent-bright`, on groups, studios, tags, galleries, images and markers
alike. The image card's O counter keeps its plate, because a long press
there takes one off; its number takes the row's colour.

### 6.2 The playing card

The signature element. When `refract-perf-layout-card` is set, a performer card
becomes a trading card:

- **Name banner** on top (`.refract-pc-name-banner`), tier-glow behind the
  name, the gender glyph sitting to its left like a type symbol.
- **Neon stat strip** over the bottom of the image: rating, age, scene count,
  o-count, country flag, each a compact icon-plus-value unit.
- **Tier label ribbon** (`.refract-pc-tier-label`) when tiered.
- **A back**: the flip button two-phase-rotates to a dossier face built lazily
  on first flip, GraphQL fired only then. The flip is faked (section 8) because
  `overflow: hidden` forces `transform-style: flat`.

The name and tier chip are never toggleable; a card must always be
identifiable. Scene cards keep the Refract chin in this mode; the trading-card
layout is performers only.

### 6.3 Top bar

Ruled 2026-12-03 (design H) and shipped in 1.26: on desktop Refract draws
the top bar itself. Above 900px a fixed bar sits inset 12px from the top,
left and right (z-index 1029) in a shadow root of its own, so no page or
plugin stylesheet reaches in. The theme's tokens inherit through the shadow
boundary, so it follows the accent, the size steps (3.6) and reduced
transparency with no rule of its own; lite is mirrored on the host as
`:host(.lite)`, which drops the blur and pins the bar opaque. At 900px and
below it is not mounted: the dock is the navigation there (6.11).

Stash's own `nav.top-nav` stays mounted, invisible and unclickable
(`.refract-tb-decoy`), because Stash and plugins still render into it.
No node in it is re-parented (7.1).

**The look** is `02_navbar.css`'s, rebuilt for one element type:

- The bar is the glass recipe (`--glass-bg`, `--glass-border`,
  `--glass-blur-xl`, `--shadow-navbar`, `--radius`), painted on a
  `::before` layer and not on the bar itself, because an element with a
  `backdrop-filter` is a backdrop root, and the drop row inside it would
  then have nothing to blur.
- Every item is the same square: `--nav-btn-size`, `--radius-sm`, bare at
  rest, lifting 1px and scaling 1.06 onto a glass plate on hover. Icons
  are 22px and step with the button (3.6). Idle icons sit at 62% white
  (`--tb-idle`), a step under the text, so the page you are on and the one
  under the pointer lead (ruled 2026-12-08).
- The current page and New wear the accent: `--accent-tint` fill,
  `--accent-glow` rim and a glow (kept by ruling, 2026-12-08). Home is the
  orb. Multiview's button is untouched (ruled 2026-12-03): its own glyph at
  77.5% of the button, with its count swapping in on a change, hover or
  focus.
- Items are spaced `max(--gap-md, 2 x --nav-gap)`.

**The order is the user's.** The bar has three zones: the front, the zone
behind the line, and the right group (by default New, the global search
trigger, Multiview, Stats, Help and Settings). A line, 2px by 22px at 38%
white, ends the front, and a chevron after it opens what is hidden. There
is no divider between the library links and the plugin buttons (ruled
2026-12-03): with free ordering a plugin can sit among the links, so a
divider there marked nothing. On first run everything present goes in
front in Stash's order, carrying over the old drag order if there is one,
with Stash's tools on the right. A plugin button that turns up later waits
behind the line; a new library link goes in front beside its neighbours.

- Drag an item, past 5px, to move it: a tilted copy follows the pointer,
  and dropping it across the line hides or shows it. The line turns accent
  while an item is moving.
- The chevron opens the hidden zone in place, sliding out to the right
  (0.26s), when there is room; when there is not, as a glass row under the
  chevron, at most 640px wide. Open, the chevron turns over and takes
  `--accent-bright`, with no tinted plate behind it (ruled 2026-12-03).
  With nothing hidden it sits at 0.28 opacity.
- A right-click, a 500ms press on touch, Shift+F10 or the context-menu key
  opens a menu titled with the item's name. A link has "Open in new tab" and
  "Open in new window" first, over a divider, because this menu stands where
  the browser's would (2026-12-31). Then "Keep in front" or "Hide behind
  the line"; for a plugin, "Show the plugin's own button" or "Show
  Refract's copy"; then, after a divider, "Reset the bar to default" (ruled
  2026-12-03). Reset is the first-run order without the old drag order:
  nothing hidden, the zone closed, every plugin on Refract's copy. The menu
  takes the house menu keys (6.24).
- From the keyboard, the arrows move focus along the bar and Space picks
  an item up; the arrows then move it, Space puts it down and Escape
  cancels. Each step is announced ("X is hidden behind the line.").
- The whole layout is one stored value, `refract.topBar`, synced with the
  other settings.

**Plugin buttons are copies.** The bar draws a copy of each plugin's button
(its icon and label) and forwards a click to the real one. A copy cannot
open a plugin's menu, which belongs to the real button and is positioned
against it, so a click first moves the real button exactly over its copy
with inline styles, clicks it, and, if it opens, leaves it visible there
until it closes. A plugin that still misbehaves can show its own button
from the menu. Plugin glyphs are never redrawn (6.20). A solid plugin icon
drawn edge to edge carries two to three times the ink of the line icons,
so each is measured once on a canvas and drawn smaller by its ink, never
below 0.72 of the box (ruled 2026-12-08); icons in the line set's range,
and every Stash and Refract icon, are left as they are.

**It falls back to Stash's bar.** Three errors within ten seconds, or a
first render that fails, removes the bar and brings Stash's navbar back,
styled by `02_navbar.css`: fixed and floating, inset 12px on three sides,
`--radius`, the full glass recipe, `--shadow-navbar`, clipping
horizontally but not vertically so active-state halos are not cut off,
drag-reorderable, and scrolling sideways rather than wrapping at narrow
widths. The same bar shows with the "Top bar" switch off (Pages and lists
Refract draws). Until the top bar draws, `refract-tb-pending` on `<html>`
hides Stash's buttons so they do not flash, for at most 4 seconds; the
class is not set when the switch is off.

### 6.4 Panels

`--glass-bg-strong` plus a blur rung. Content sets its own rhythm; the panel
supplies the rim and the floor and nothing else. Remember section 3.2: a child
of a glass panel cannot paint its own glass without reading as a lighter band.

**Free user text never sets a panel's height.** Descriptions, details, titles
and file paths are unbounded input; the composition gives them a budget
(line-clamp or max-height plus a disclosure to expand) and the budget comes
from the layout, not the content. The canonical failure: a 1,838px scene
description pushed the tag list to y=2246 inside an 890px panel, leaving
everything below it invisible with no signal that it existed. Clamp with a
visible affordance; do not solve it with an inner scrollbar, which is the P7
failure wearing a different hat. This applies to every surface that renders
user-entered text, cards included.

### 6.5 Buttons

The primary recipe, from `09_buttons.css`:

```css
background: var(--accent-tint);          /* 0.12 accent */
border: 1px solid var(--accent-glow);    /* 0.28 accent */
color: var(--accent-bright);
border-radius: var(--radius-sm);
font-weight: 600;
/* hover and focus: fill to 0.22, glow shadow, text to --text */
```

**Deliberately no backdrop-filter.** The rule hits every primary button on the
page, which can be 30 to 50 on heavy pages, and each blurred button is its own
GPU compositor layer. Accent tint plus accent-glow border is readable without
blur. This is the template for any repeated control: blur is for the few large
surfaces, never for the many small ones.

The **minimal** variant (`.btn.minimal`) is the icon-only button: transparent
fill, transparent border, no shadow, no blur. The glyph is the button. Used for
the favourite heart and its peers.

Ruled 2026-10-26: **the icons beside an entity's name are minimal buttons.**
Favourite, organised and external-link icons take no plate at rest,
`--fill-4` on hover, `--text-muted` until they hold state and their state
colour when they do. Plated, they read as more pills in a header that
already had too many.

Destructive actions, ruled 2026-08-30 and revised 2026-10-26: **destructive
actions live in a menu, not in a row of peers.** On an entity header that
menu is the "..." menu (6.24): Delete is its last item, after a divider, in
`--danger-light` ink, named for its object ("Delete performer...") and still
behind Stash's own confirmation. The performer band's inline Delete, which
was the reference for the exception below until the revision, moved there.
**Inside an edit form, a destructive action may sit inline in a row of
peers when it wears the quiet danger recipe** - danger tint fill, danger ink
(3.1), never primary weight - and repeating rows may use compact danger
remove buttons (the string-list pattern). The distinction is the context's
own contract: an edit form is where the user came to change things, so a
quiet red door there is honest; the same door in a browsing row is an
ambush.

A counter that happens to be clickable is a readout, not a button, and must
not dress like one.

### 6.6 Inputs and forms

Glass inputs: `rgba(255,255,255,0.04)` fill, `--glass-border` rim, `--text`
ink, `--fs-sm` in dense contexts and `--fs-base` elsewhere. Focus is an accent
event, not a browser default:

```css
border-color: var(--accent-glow);
box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.15);   /* 3px on selects */
outline: none;
background: rgba(255, 255, 255, 0.09);                  /* one step up */
```

Focus must always be visible; the rule above is the house focus ring. Input
groups (prepend button plus field) merge into one pill: the seam edge of each
half flattens its radius. Do not force `border-radius` with `!important` on a
high-specificity input selector; it blocks the downstream pill-merging rules,
which is a bug that already shipped once.

The new-performer page has one action (ruled 2026-10-20): "Add to library".
"Add and start another" was removed. A second submit that differs only in
where it lands afterwards is not worth a button. The New and Edit
performer pages are 6.26.

**Bulk edit checkboxes show three states** (issue #7, 2026-11-30).
Refract draws every checkbox itself (`appearance: none`), which also drops
the browser's indeterminate dash, so `:indeterminate` draws a dash. In the
bulk edit dialogs (organised, favourite, ignore auto tag) unchecked means
"set to not", so there it is drawn as a red X, the idiom of Stash's own
three-state checkbox; plain checkboxes elsewhere are unchanged.

**Settings rows Refract draws** (built 2026-11-02 from the user's picks:
calm names, values in a field, editing in place). Refract's section
renders inside Stash's own Interface panel, through the panel's patch
point, and owns two kinds of row there:

- A row that changes a value shows the value in a field you click,
  "Not set" when empty, and a path cut from the left. Rows that print no
  value, or name their own button, keep Stash's line and button.
- A row that opened a dialog opens in place instead: Stash's own field,
  Cancel and Save, Enter saving in a one-line field and Escape cancelling,
  with the same validate and save steps as Stash's dialog.
- Every owned row renders under a boundary that falls back to Stash's row.
  Names are 14px semi-bold, descriptions 12.25px at a reading width, row
  buttons one quiet style on one line, and on a phone the tab list is one
  sideways strip that brings the open tab into view.

### 6.7 Pills and chips

`--radius-pill`, `--fs-sm`, glass fill, hairline rim. They are readouts first
and controls second. A pill that mutates something must look different from a
pill that reports something. Eleven identical 26px circles in one row
communicates nothing, and that is exactly what the scene panel action bar
shipped.

**One chip material** (ruled 2026-10-26). Every read-out chip rests on
`--fill-3` under `--glass-border` and takes `--fill-4` under
`--glass-border-bright` on hover: aliases, tags on every page that lists
them, Stash ID pills, and the play and O counts on the scene strip. A
control chip, one that changes something, wears `--accent-tint` under
`--accent-glow`, which keeps the sentence above. A read-out chip resting on
`--fill-4`, the hover step, or under a 0.14 rim is drift. Photo avatars keep
their own 2px rim: they are pictures, not chips.

**Line-height must clear the font box (ascent plus descent), or the line box
must be centred explicitly.** A pill set `line-height: 11.5px` against Albert
Sans's 14px font box at that size sent the half-leading negative, silently
dragging its baseline 2px up while its neighbours sat 3.13px low: 5.1px of
spread across one row of pills, invisible in the source and unmeasurable by
eye. Negative leading never announces itself; when a row of chips will not
align, check the line-height against the font box before touching padding.

**Positive leading and a centred line box are still not centred text.** A
chip with healthy line-height and `align-items: center` measures centred to
a hundredth of a pixel by `getBoundingClientRect` and can still sit 1.5px
high, because the line box it centres reserves descender space and the cap
band inside it therefore sits about a pixel above the box. The counter
pills read that way against their own icons while the box model said they
were perfect. **Audit a row by scanning the rendered ink against the pill
it sits in.** In this panel every correctly-set chip lands its ink at +0.50
from the pill centre, icons included, so anything that is not +0.50 is the
thing to fix. Asymmetric vertical padding moves a flex-centred line box by
half the difference, and Chrome rounds the result to whole pixels at 1x, so
pick the value from the measurement rather than from the arithmetic.

### 6.8 Popovers and hover cards

Bootstrap's variables are re-pegged at body level so they cascade everywhere:
`rgba(20,20,24,0.97)`, 12px radius.
Do not restyle a popover locally; fix the variable.

Dropdown menus take `--radius-sm` with 0.4rem of padding (`04_filters.css`),
so an item's hover plate is concentric (3.4): 12px less 0.4rem, 6.4px. It
was a literal 8px until 2026-10-26.

Refract also injects its own hover cards (performer circles on scene cards, tag
popups). Two rules earned there:

1. **The popup stays open while the mouse travels to it.** Show on hover of the
   badge OR the popup itself, so the cursor can cross the gap without
   dismissal.
2. Injected popovers portal to body level and get the thin scrollbar (6.10),
   never an inner scroll trap inside a card.

### 6.9 Toasts and status colour

Status tints layer ONTO the glass; they do not replace it:

| State | Fill | Border |
|---|---|---|
| success | `rgba(46,125,91,0.22)` | `rgba(46,125,91,0.45)` |
| danger | `rgba(var(--danger-rgb),0.22)` | `rgba(var(--danger-rgb),0.5)` |
| warning | `rgba(232,121,43,0.2)` | `rgba(232,121,43,0.45)` |

Danger rows use the 3.1 danger tokens (ruled 2026-08-30; the toast's old
`217,45,32` crimson was the one stray and was folded onto `--danger-rgb`, a
slight visible warm-up at 0.22 alpha). Success and warning stay literal until
their families are ruled.

The rule this encodes: **state must survive the glass.** The original flat
glass toast beat Bootstrap's `.bg-success` / `.bg-danger` with `!important`, so
a failed task and a successful one rendered identically and an error carried no
signal at all. Whenever a themed surface can carry semantic state, check that
the state still reads after theming.

### 6.10 Scrollbars

Thin, track-less, accent-thumbed:

- Width 8px on content panes, 4px inside popups.
- Thumb `rgba(var(--accent-rgb), 0.35)`, hover `0.6`, pill radius. Quiet
  contexts (tag popups) may use `--glass-border` instead of accent.
- Track transparent, always.

A scrollbar is chrome; it gets accent only because it is interactive.

**These widths only exist through `::-webkit-scrollbar`, and Chrome discards
every one of those rules for an element that has a standard scrollbar property
in effect.** `scrollbar-width` and `scrollbar-color` are INHERITED, so an
ancestor setting either -- `.scene-tabs` sets the colour for the whole detail
column -- silently disables the pseudo-element styling for everything inside
it. The element then draws the 15px platform default in theme paint, with
Windows arrow buttons: the one width nobody chose. Adding the standard
properties back only trades 15px for the 10px Chrome calls thin. What restores
the intended bar is resetting them, `scrollbar-width: auto` and
`scrollbar-color: auto`, which hands the element back to `::-webkit`; measured
in the rating drawer at 15 then 10 then 4. Firefox has no `::-webkit` and keeps
its platform bar in either case. Never read a width off the `::-webkit` rule --
measure `offsetWidth - clientWidth`, which is also the only honest source for
any layout that has to compensate for the gutter.

### 6.11 Mobile chrome

Below phone widths Refract does not shrink the desktop navbar; it replaces it,
ground-up, width-driven (any narrow viewport, not touch-gated):

- **Bottom dock**: an edge-to-edge native-feeling tab bar. 3.5rem content
  height, near-black fill, hairline top border, 12px blur, safe-area inset
  folded INSIDE the bar so it reads as device chrome rather than a floating
  element. Essential routes one tap away, burger tile at the end.
- **Drawer**: a body-level overlay of route tiles, opened by the burger, closed
  by it too (dock 110 sits above the scrim 99 so the burger stays reachable).
- **Scrim**: dims the page under the drawer.

Breakpoints in use: 600, 768, 900, 991, 1200 max-width, with 12_mobile loaded
after the desktop sheets so its rules win. The scene page stacks player over
panel below 1200 (section 3.6); the card grid drops to two columns on phones.

The dock deliberately breaks the floating-glass language: at phone size the
theme imitates the platform's own chrome instead of its desktop self. That
trade is settled.

The dock's icons are the user's to pick, up to six, plugin buttons
included (Settings > Interface > Refract > Mobile dock). The dock, its
drawer, the dock picker, the top bar and the fallback bar draw Stash's
routes with one icon set (6.12).

Proposed, from the rule `12_mobile.css` states in its own comment:
anything fixed to the bottom of a phone page sits above the dock, never
under it: it reads `--refract-dock-footprint` (the dock's height plus its
bottom inset, defined at 900px and below) for its `bottom`, and the page
under it pads by the same amount. The Edit page's foot (6.26) is the
reference.

### 6.12 Iconography

- Inline SVG only, sized by the text box, coloured by `currentColor`. Two
  families in use: filled Font Awesome-style paths (matching Stash's own icon
  set) and stroke-based glyphs; keep to those, matching whichever the
  surrounding Stash context uses.
- **Navigation has its own line set** (ruled 2026-12-03: 22px, the first
  pick for every icon, navigation only). It is drawn to match the
  Multiview glyph: one 1.75 round stroke on a 24 grid with a 2.5 inset,
  closed shapes, tiles at radius 2 to 2.25 and a full frame at 3.5, two
  units between parts. `MOBILE_NAV_ICONS` in `refract.js` holds it, and
  the dock, its drawer, the dock picker, the fallback bar and the top bar's
  Stash items all draw from it. The card counters keep the older drawings
  (`CARD_COUNT_ICONS`), and plugin buttons keep their own icons: two
  plugins' icons were redrawn in the set and put back the same day at the
  user's word, so a plugin's glyph is its author's (6.20).
- **Never emoji.** Beyond the house style rule, there is a technical one: on
  Windows, emoji glyphs render as colour bitmaps that ignore `fillStyle` and
  `currentColor` entirely. The heart is drawn as bezier paths for exactly this
  reason.
- Icons inherit their text colour and therefore theme for free. An icon with a
  hard-coded fill is wrong in seven accents.
- **For a glyph you do not own** (a plugin's unicode star with an inline
  hard-coded colour): hide the native glyph and draw a data-URI SVG as a CSS
  mask with `background-color: currentColor`. The element's DOM and handlers
  are untouched (P4), and theming plus hover states come free on a control you
  cannot edit.

### 6.13 The eyebrow, and micro-type

The house label pattern for section headers, column labels and stat captions:
`--fs-xs`, weight 600 to 700, uppercase, tracked. The tracking ladder is
tokenized (2026-08-28): `--track-tight` 0.04em, `--track-label` 0.06,
`--track-eyebrow` 0.08, `--track-wide` 0.1, `--track-display` 0.14. Body text
sits at the global `0.005em` and never gets tracked wider; micro letterfit on
display text (0.01 to 0.02em) is a different job and stays literal.

An eyebrow labels; it is always `--text-muted` or accent, never brighter than
the content it introduces (P1).

### 6.14 Modals and dialogs

The modal is NOT the standard glass recipe, deliberately:

```css
background: rgba(11, 11, 11, 0.94);   /* near-opaque neutral, not --glass-bg */
border: 1px solid var(--glass-border);
border-radius: var(--radius);
backdrop-filter: var(--glass-blur);
color-scheme: dark;
box-shadow: var(--glass-shadow), 0 0 0 1px rgba(0,0,0,0.35) inset;
```

Two rules inside it:

1. **Neutral grey, never a blue-ish mix.** An `(n, n, n+4)` background reads
   as blue next to `--bg-0`. The fill is exactly neutral.
2. **Headers justify flex-start, never space-between.** A two-child header
   with `space-between` once put 399px of nothing between an icon and its
   title in a 498px bar. The close button reaches the right edge with
   `margin-left: auto`, which only works from flex-start.

Dialog column labels use the eyebrow (6.13) with a hairline underline. An
empty `.modal-footer` child is display-none rather than left to reserve ghost
space.

### 6.15 The lightbox

Viewer chrome floats like the navbar: the footer is a fixed bar inset 12px
left, right and bottom, near-opaque dark (`rgba(18,18,22,0.92)`), hairline
rim, three anchored groups (left, centre, right). The mutation watcher pauses
while the lightbox is open, so nothing injected may rely on observer ticks
inside it. Media stays the subject (P1): chrome sits at the edges and never
overlaps the image.

### 6.16 The scene player

Redesigned separately and settled (section 8), but its vocabulary is design
law for anything added near it:

- **Chrome lives on the wrapper.** Border, radius, shadow and margin belong to
  `.video-wrapper`, not the video element.
- **Idle fade is asymmetric.** Controls and overlay leave together on a slow
  1s fade when the user goes inactive; pointer-driven hides (mouseleave,
  keyboard handoff) keep a 0.2s snap. Slow out, fast when intentional.
- **Long enough to use.** The controls stay 2s after the last movement, 3s on
  a touch device (Stash asks for 0.7s). A finger wakes them as a mouse does,
  and a bar that has faded takes no press.
- **One clock while paused.** The bar and the centre buttons come and go
  together, on the pause-idle timer; an open quality panel holds both.
- **One press plays.** When a file fails and Stash moves on to its next source,
  the press is asked for again. The spinner never takes a press.
- **Double tap is ten seconds**, back on the left of the picture and forward on
  the right, ten more for each further tap. A dark curve on that side says how
  far; the centre buttons and the bar stand aside for it. One tap stays what it
  was, at once: never wait to see whether a second follows.
- **Stacked, the box is the picture's shape.** Below 1200 it takes the file's
  own ratio when that is narrower than 16:9, up to 70% of the screen; wider
  pictures keep 16:9. On a phone the bar is the seek line over one row of
  controls, and never a third row: the length gives way first.
- **The keyboard belongs to the player.** A control pressed over the picture
  gives the focus back, or Stash's keys go dead when the control fades.
- **The speed shows when it is not 1x.** It is kept from scene to scene, so it
  comes out of the source panel into the bar for as long as it differs.
- **The overlay hides while scrubbing** so it never sits on the frame being
  previewed.
- **Unknown controls stay visible.** A third-party plugin's player button gets
  default placement, never display-none; Refract only styles the controls it
  knows.
- The scrubber groove uses `--shadow-inset-track`; centre overlay buttons
  (back, play-pause, forward) appear on hover only.

### 6.17 List and table views

The table view is a glass shell: `--glass-bg` fill, hairline rim, `--radius`,
with Bootstrap's table variables re-pegged at body level (transparent bg,
0.02-alpha stripes, 0.045 hover). Header cells are sticky at `top: 0` with
`--glass-bg-strong` plus a blur rung; the sticky offset is 0 because
`.table-list` is its own scrollport, not the window. The background moves onto
the `th` itself because a sticky cell paints its own layer.

### 6.18 Floating platforms

Two more members of the floating-chrome family, both pill-shaped
(`--radius-pill`) to distinguish them from the rectangular navbar:

- **The toolbar pill** behind the filtered-list toolbar, painted via
  `::before` so React inline-style overrides on the toolbar itself cannot wipe
  it, with negative inset for breathing room.
- **The pagination capsule**, fixed bottom-centre, z 400. Width is
  content-sized (`width: auto` plus a viewport max), because a stretched
  wrapper once took clicks across the whole page width.

A new floating control joins this family: pill, glass, fixed, inset from the
viewport edge, never touching it.

### 6.19 Selection mode

The card checkbox is custom-drawn (`appearance: none`), sits top-left inside
the card, and is invisible until the card is hovered or it is checked. Checked
state fills accent. It uses `--glass-blur-xs`, the one small-control exception
to the no-blur-on-repeated-controls rule (6.5), acceptable because at most a
handful are visible mid-interaction. Beware: `:has(.card-check:hover)` in the
grid is the known scroll-perf hazard (section 7); new selection affordances
must not add another.

### 6.20 Theming third-party plugins

`13_plugins.css` re-skins other people's UIs (multiview, Ascension,
advanced-rating, ThumbPreviews, DiceR, SFWSwitch, date pickers, and more).
The law for adding one:

1. **Theme their surfaces with our tokens; never change their behaviour.** P4
   applies doubly: it is not even our state to break.
2. **Their DOM is weather.** Selectors must tolerate the plugin being absent,
   renamed, or updated; a broken plugin selector may not damage the base
   theme. Scope every rule to the plugin's own root class or id.
3. **Navbar injections get slot ordering, not redesign.** A plugin's navbar
   button is arranged into the icon row and inherits `--nav-btn-size`; its
   glyph is not redrawn. In the top bar (6.3) the button is a copy that
   clicks the real one, placed wherever the user puts it, and a solid
   glyph is drawn smaller by its ink so it weighs what the line icons
   weigh. Its shape stays the plugin's, but it is drawn in the bar's icon
   colour (its fills and strokes become `currentColor`), except a colour
   that carries state, such as a switch that turns green when on, which
   is kept.
4. Minimal-compat is a valid tier: some plugins (stashGlobalSearch) get one
   tweak, not a re-skin. Match effort to how visible the plugin's UI is
   inside the theme.
5. **A plugin control with a hard-coded look gets the mask treatment**
   (6.12): hide its glyph, repaint with a currentColor mask, never edit its
   element.
6. **On a page Refract draws, a plugin that hooks Stash's DOM finds a
   place made for it** (proposed as a rule; the performer slot itself was
   ruled 2026-11-29). The owned pages do not render the nodes such
   plugins look for, so each known hook gets an empty, boxless slot of the
   same shape: a `div.performer-head` with the name in a hidden `h2`, in a
   row of its own under the aliases, for plugins that
   add rows after the performer's name. On the home page the override
   returns Stash's own tree untouched, so a plugin that adds rows to
   `.recommendations-container` from an `after` patch finds it, and its
   rows land between the canvas rows. A slot shows nothing and moves
   nothing until a plugin puts a node in it.
7. **Where a plugin draws the same thing as Refract, one of them steps
   aside** (proposed; it describes what is built). Performer Tags
   Overhaul's grouped tag panel replaces Refract's tag row on the
   performer page; Ascension's match history shows by default and a
   switch ("Ascension match history") gives its room back (2026-12-07). A
   plugin panel's columns keep their room (Performer Tag Based Supporting
   Images), so nothing slides under them.

### 6.21 Voice

The words are part of the theme and follow the same discipline:

- **British English**: colour, customiser, organised, favourite. Refract's UI
  copy, settings labels and README already are; stay consistent.
- **Sentence case everywhere**: "Accent colour", "Rating flourish", "Show
  performer names". Uppercase belongs to the eyebrow treatment (6.13), not to
  the words themselves.
- Labels name what the user controls, in their vocabulary, not the
  implementation's: "Lite mode", never "disable backdrop-filter".
- A control says what it does: the plain verb, no cleverness. Counters are
  nouns. Toggles are states.
- **Say it once, in a few words** (ruled 2026-12-30: "no need to be so
  verbose"). A button is two or three words, in Stash's own terms where it
  has them: "Scrape with...", never "Fill from a stash-box or scraper". A
  setting's help is one short line on what changes for the user, not how it
  is built or when it takes effect. Never repeat in a sentence what a label
  or a button beside it already says. Only a warning about something lost
  for good earns a sentence of its own.
- No emoji, no em dashes, anywhere, ever.
- Errors say what happened and what to do, specifically. A toast that cannot
  say which of success or failure occurred is the 6.9 bug in words.

### 6.22 Empty, failed, resolving

Nothing here is designed yet (section 9 says so honestly); this is the law for
when it is:

1. **An empty slot carries information, and a repeated placeholder destroys
   it.** In a grid where the image is the identifier, ten identical
   silhouettes are anti-informative: they read as "dull photo", not "no
   photo". The slot promotes whatever field is doing the disambiguating
   instead.
2. **Absent, failed and resolving are three different states.** Absent is
   permanent and says so. Failed to load is not permanent and deserves a
   retry affordance. Resolving must hold the slot's dimensions so the grid
   does not reflow when it lands.
3. An empty screen is an invitation to act (6.21): it says what would fill it
   and offers the action, in the interface's voice.

### 6.23 Tabs and segmented controls

Ruled 2026-08-30: **tab links take `--radius-sm`.** A tab is a rectangular
door into a rectangular panel, and a pill-shaped door reads as a button. The
pill silhouette belongs to the 6.18 floating family: floating segmented
controls stay `--radius-pill`, because they float free of any panel they
would need to match. The shape is the type signal: rounded rectangle = takes
you somewhere in place, pill = floating chooser.

Corrected 2026-10-26: **the entity pages' scope control takes
`--radius-sm`**, as it has since it shipped on 2026-08-29; the ruling above
named it in the pill family by mistake. It sits in the page flow above the
tabs and changes the list in place, so by the type signal it is a rounded
rectangle. Each segment is also a two-line tile, eyebrow over figure: a pill
end on it is a semicircle as tall as the tile, with the left-aligned label
inside the curve.

### 6.24 The entity header

Ruled 2026-10-20 and built 2026-10-26: performer, studio, tag and group
pages share one header.

- **The action row is Edit, at most one more action, then a "..." menu.**
  The "..." button is a square of the row's own height holding three dots
  (a 16px glyph), named "More actions" for assistive tech. On desktop the
  row sits top right beside the name. At 600 and below it takes a
  full-width row of its own under the name: Edit and the one more action
  share the width equally and "..." is a 44px square at the end.
- **The menu** hangs from the trigger's right edge, 4px below it, 12rem to
  18rem wide and never wider than the viewport less 2rem. It lists the
  entity's own actions in Stash's order, then a divider, then Delete (6.5).
  Its items are 44px tall at 820 and below or on a coarse pointer. Arrows
  walk the items, Home and End jump, Escape closes it and returns focus to
  the trigger, and Tab or a press outside closes it.
- **Where Refract does not own the page** (the tag and group pages on a
  Stash older than 0.32, which cannot patch them, or with their switch
  off), the menu is a proxy (P4): Stash's Merge and Delete stay in their
  row, hidden, and the items click them, so Stash's own dialogs run. While
  open, the menu moves to the end of the body, fixed, so no ancestor can
  clip or offset it; scroll or resize closes it.
- **Plugin buttons take a line of their own under the row**
  (performerSource's "Better image..." and "Back image...", any
  `.details-edit` injector), never between the page's own controls. On a
  phone they share that line's width and stack their note under their
  label.
- **The rating is a chip.** On every entity that has a rating it is the
  scene page's tier chip: one pill naming the tier and the score, in the
  tier's colours, that opens the stars as a drawer. Unrated, it reads
  "Rate". The stars are never drawn full width at rest. On desktop the chip
  is 2rem tall and the stars open inline beside it. At 820 and below the
  chip and any plugin button beside it are 32px, with a 44px hit band on
  coarse pointers; open, the stars take a line of their own on a `--fill-2`
  plate under a `--glass-border` rim, centred, each star 26px inside its
  44px target, with Stash's own score pinned to the plate's right edge so it
  cannot push the stars off centre. Escape and a press outside close the
  drawer; the rating keys keep working while it is closed.
- **The rating group keeps its element and its one static React child**,
  because plugins (Advanced Rating, Ascension) append to it. It gives up its
  box (`display: contents`) so the chip, the stars and plugin buttons line
  up as one row.
- **The performer header states only what the tabs do not**: Ranking and
  Active. The scene count is the Scenes tab's. The performer page's card
  stays 340px wide (section 8).
- **The read-out states what is filled in.** Penis length and circumcised
  show whenever they hold a value, for any gender, as Stash's own details
  panel does (ruled 2026-12-01). Only the edit forms hide those two
  inputs, and only for Female (forum #218).
- **Plugins that add rows under the name get a slot there**: a boxless
  `div.performer-head` in a grid row of its own under the aliases, over
  the standing row (ruled 2026-11-29; 6.20 rule 6). Empty, it takes no
  space and moves nothing above it.
- **Details and a group's synopsis run the full width of the page**
  (forum #215, 2026-11-29). The 72ch measure they had is gone.
- **Edit on Refract's performer page opens Refract's Edit page** (6.26),
  unless "Edit opens" is set to Stash's form.

### 6.25 The scene strip

Design C, ruled 2026-10-20 for phones and extended 2026-10-26 to desktop
from 1200px, where the panel is a column beside the player: the strip is
one 42px bar. The facts lead (the tier chip as star and number, then the
play and O counts, each 32px) and the actions follow at the far end
(favourite, organised, multiview, external player, the menu) as bare 18px
glyphs in 32px boxes. Between 600 and 1200 the panel sits under the player
at full width and the strip keeps its earlier layout.

### 6.26 The performer forms: New and Edit

Stash gives no patch point for its performer form (7.23), so Refract draws
two pages of its own on one field sheet, one model and one live card, all
in the `pages-create` bundle.

**New performer** (designed as "The Mint", built 2026-09-29) replaces
Stash's form at `/performers/new`.

- Type a name and press Enter to search the chosen stash-box or scraper,
  or paste a link to read it with a scraper. It searches on Enter, on
  arriving with a name, or when the source changes, never on a pause in
  typing (ruled 2026-11-27); a 500ms pause only checks the library, and
  the page says when the name is already in it.
- Results show as the cards they would become, carrying only the pills
  the form can fill: age, height, career, measurements and weight (the
  user's ask, 2026-10-02: a new performer has no scenes or O count yet).
- One action, "Add to library" (6.6).

**Edit** (ruled 2026-12-11, shipped in 1.27) is the New page's twin for a
performer already in the library. Edit on Refract's performer page opens
it in place of the profile.

- **Two columns**, 380px and the rest, 36px apart. On the left, sticky
  under the top bar: "Back to" the performer, their card, the picture
  strip, and the Card pictures tiles (6.27). The card is Stash's own
  performer card, inert, redrawn from the sheet 250ms after typing stops,
  so it follows the sheet as you type. A left column taller than the
  window sticks by its foot, so the tiles stay reachable. At 900px and
  below the page is one column in that order, the sheet last.
- **The sheet** opens with "Editing" and the name.
  Fields are grouped as on the New page: Identity, Appearance, Marks and
  notes, Career, Links, Tags, Stash IDs, Custom fields. A changed field's
  label takes the accent and its rim brightens.
- **The foot** holds Save, Cancel, the change count ("No changes yet", "1
  change", "4 changes", announced politely) and "Use Stash's
  form". On desktop it sticks to the bottom of the sheet; at 768px and
  below it is fixed 8px above the dock (6.11). Save is off with nothing
  changed and reads "Saving" while it works. A failure says so in the
  foot, and says when Stash did not confirm the save, so it may not have
  happened.
- **Leaving.** Cancel sends nothing and closes. "Back to", the browser's
  own navigation and "Use Stash's form" ask before dropping
  changes. Closing returns to the place on the performer page you left.
- **Scrape with...** (Stash's own words for it) opens the New page's search
  in its panel (a full-height sheet on a phone): the source inside the
  field, and the results as the cards they would become, two across on a phone and
  three where there is room. It opens already searching the first source
  for the performer's name, one request, as Stash's own dialog does; after
  that it searches on Enter or a change of source. A stash-box result the
  performer already carries the ID of says "Already linked". The panel sits
  over the foot, so nothing covers the answer (2026-12-30: the first
  version was a list of bare names inside the sheet, under the foot).
  Picking a card closes it and lists what would change when you save: each
  field's old value struck through and muted, then its new value in the
  accent, read to assistive tech as "becomes". A single value replaces the sheet's;
  aliases, links and tags are added to; a stash ID replaces only that
  stash-box's entry. Pictures the fill brought wait in the strip under the
  card, and the current picture stays until another is picked. "Undo"
  puts back every field not edited since; "Keep" closes the list.
- **Stash's form is one link away**, for plugins that hook Stash's form
  (the image croppers). On a phone the link moves up beside
  "Scrape with...".

**Saving rules.** These are why the page exists (7.22), and the smoke
suite saves through every one of them (10.4).

- Only the fields the user changed are sent, and validation looks only at
  changed fields.
- Custom fields go as `partial` (keys added or changed) and `remove` (keys
  deleted), never `full`, so a key another plugin wrote is never wiped.
- `refract_front` and `refract_back` (6.27) never appear in the sheet, are
  never written by it, and are refused if typed as new keys.
- The sheet opens from the performer as stored now, read from the server
  rather than from the copy the page holds. At save, each list the user
  changed (aliases, links, tags, stash IDs) is read again and sent as the
  user's own additions, removals and renames laid over what is stored, so
  a change made elsewhere while the page was open survives. A list that
  comes out as stored is not sent.
- A custom field that held a line break opens in a box of several lines
  and keeps its line ends.

**Borrowed, not rebuilt.** Dates, country, tags and custom fields are
Stash's own inputs (`DateInput`, `CountrySelect`, `TagSelect`,
`CustomFieldsInput`) taken from `PluginApi.components`, so they behave as
in Stash's form and a plugin that patches one of them patches it here too.
Each has a plain fallback that says to use Stash's form if the component
is missing, and each is named by its row's label for assistive tech.

**Built but not ruled** (proposed, awaiting the user's word):

- **"Edit opens"**: Refract's page (default) or Stash's form, under
  "Performer page" in the settings. With Stash's form, Edit opens Stash's
  form and the card picture tiles return to the profile. It was added in
  the build, not asked for.
- **Cancel discards without asking.** "Back to" asks; Cancel, being the
  explicit verb, does not.
- **Edit has no address of its own.** It is a mode of the performer page,
  so a reload or a shared link lands on the profile.

### 6.27 Card pictures

Ruled 2026-11-29 (board A) and shipped in 1.26: two tiles, **Front** and
**Back**, open one crop sheet that sets how a performer's playing card
looks, without changing Stash's data unless asked to.

- **Where the tiles are.** Under the card on the Edit page (6.26). On
  Refract's performer page only when "Edit opens" is set to Stash's form
  or the Edit page cannot load. On Stash's own performer page, placed
  under its header, when Refract's performer page is off
  (`refract-cp-stash-tiles`), and not while Stash's edit form is open.
  They left the profile for the Edit page on 2026-12-11.
- **The tiles** are controls, not chips: two columns 8px apart (one
  column in a container 300px or narrower), each `--fill-2` under
  `--glass-border`, `--fill-4` and `--glass-border-bright` on hover,
  `--radius-sm`, holding a 44 by 66 thumbnail, an eyebrow ("Front",
  "Back"), its source in plain words ("Performer image, cropped", "Your
  pick", "Top-rated scene, your default") and the action in
  `--accent-bright` ("Crop...", "Change...").
- **The sheet.** On desktop, a centred dialog (at most 1280 by 860,
  `--surface-solid`, `--radius`, over a `--glass-blur-sm` backdrop at
  `--z-overlay`) in three columns: what to pick from, the stage, and "On
  the card", a live preview with the save choice. At 600px and below, a
  bottom sheet with a grab bar, the pick list as chips, and 44px targets.
- **The frame shows what the card will cover**: on the front the name
  banner and the stat pills, on the back its own parts, each measured off
  the real card rather than assumed, drawn as striped, dashed and labelled
  zones. Outside the frame the picture dims. The arrow keys nudge the
  frame 2px, 10 with Shift.
- **Sharpness is stated, not guessed**: "Sharp at every card size" or
  "Soft on the largest cards", against the largest card this screen draws,
  in device pixels.
- **Front saves one of two ways.** "Crop the card only" keeps Stash's
  whole image and stores the crop; "Replace the image" stores only the cut
  in Stash, behind a confirmation whose focus starts on "Keep the
  original". For a picture from a file only Replace is possible, and
  before Stash 0.28, which has no custom fields, Replace is the only way
  to set either side. Crop-only is the default, an unruled choice made in the
  build (proposed).
- **Back sources**: your default, the front cropped on its own, one of
  twelve scenes or twelve photos by rating, a file or a link. A link from
  a site that refuses CORS is allowed with a warning: it shows on the
  performer page but not in the card grid (7.27).
- **Storage**: the custom fields `refract_front` and `refract_back`,
  versioned JSON, written as `partial` and `remove`, never `full`. They
  are machine data, not user content: hidden from the performer page's
  custom fields, left out of the Edit sheet, and ignored when deciding
  whether a performer has custom fields to show.
- **Drawing**: the canvas grids, the home rows, the DOM cards and both
  card backs read the same fields. Until they arrive, cards known to have
  a front crop are held back (at most 1.5s), so a card never draws the
  old framing and then jumps. A pick that fails to load falls back to the
  performer's own image, uncropped.
- **Keys**: Escape closes the innermost thing first (the confirmation,
  the link form, then the sheet) and never closes the sheet mid-save;
  Tab stays inside the sheet; focus returns to the tile that opened it.

The "Set image (back)..." button beside Stash's "Set image..." and its
popover picker are gone; the tiles are the one way in.

---

## 7. Platform physics

Constraints from the substrate. Breaking one of these has already shipped a
bug.

1. **Do not move React-managed nodes.** Relocating a node out of React's tree
   desyncs its fiber: detached handlers, orphaned nodes on re-render. This
   caused a data-loss bug on the scene date field. Leave the native node where
   React put it, hide it with CSS, and inject a proxy that forwards clicks. The
   rating popover does this correctly: the stars never move, CSS paints them
   into a popover.
2. **`:has()` has a budget and the card grid has spent it.** It is fine in a
   detail panel (one instance, a dozen rows). It is a known scroll-perf problem
   in the grid, where `:has(.card-check:hover)` re-fires as every card passes
   under the cursor across a 19,000-element page. Style recalculation, not
   paint, is the cost: 117ms per pass, measured. `:has()` also sets the browser
   floor (Chrome and Edge 105, Safari 15.4, Firefox 121).
3. **Third-party plugin elements may be absent, and may change shape per
   state.** Advanced Ratings, multiview and the better-image picker all
   inject into Refract's surfaces. A design may use them when present, must
   not look broken when absent, and must not reserve space for something that
   is not there. The sharper trap is state: Advanced Rating renders a star, a
   plus and a badge when incomplete, and a star and a plus with NO number at
   all when complete. A design measured against the one state it happened to
   open in is wrong in the others. Measure every state of a third-party
   control before styling it.
4. **Self-hosted assets resolve under `/plugin/refract/assets/<path>` only.**
   The plain `/plugin/refract/<path>` route serves manifest-listed CSS and JS
   and silently 404s everything else.
5. **`refract.js` is one ES5 file with no build step; the bundles are
   built.** `refract.js` is a single IIFE. Injected markup is built with
   `innerHTML` from a template, which makes novel layout cheap and makes any
   build-time abstraction impossible. Every surface Refract draws itself
   (P4) is a TypeScript and React bundle in a folder of its own (`pages`,
   `grid`, `pages-create`, `topbar` and the rest), built with Vite and
   committed with its `dist/`, because Stash loads exactly the files the
   manifest names and nothing builds on the user's machine. Three rules
   follow, each learned from a fault:
   - React is never bundled. It resolves to `PluginApi.React`, so a page
     runs on Stash's own React; a second copy has its own hook dispatcher
     and every hook throws.
   - A bundle leaks nothing into the page. Stash loads every plugin's
     script into one document, so the build target is ES2022: at a lower
     target the compiler writes its helpers as globals outside the IIFE,
     another bundle's helpers of the same minified name overwrite them, and
     one grid drew nothing from a single TypeError (2026-09-12).
   - A conflict in a `dist/` file is resolved by rebuilding from the merged
     source, never by merging the minified text.

   The bundles and `refract.js` talk through a few named globals
   (`window.RefractPerformerEdit`, `window.RefractCardPictures`, the top
   bar's bridge). Each carries a version, and the side that finds its
   partner missing falls back instead of failing.
6. **One consolidated MutationObserver** drives a debounced `runAll()` that
   calls every DOM-augmenting function inside `try/catch`. New DOM work
   registers there. It pauses while the lightbox is open.
7. **Stash renders duplicate pagers**, top and bottom. Refract tags all but the
   last for hiding. On `/scenes` the top wrapper is also the totals summary, so
   naive hiding swallows the stats.
8. No emoji. No em dashes. Anywhere: CSS, JS, UI copy, commit messages.
9. **A selector group's specificity is its MOST specific selector, not the
   one you happened to read.** `08_misc_mid.css:2658` groups
   `.rating-stars .btn.btn-secondary.minimal` with `.rating-stars button`;
   the second is (0,2,2) and the first is (0,5,1), so a new rule pitched to
   beat (0,2,2) lost. The five stars were the only controls out of 39 that
   stayed without a focus ring while every other one was fixed, and the
   source looked correct. Count every selector in the group, or check the
   computed style and let it tell you. It has cost two rounds in one
   session: the same mistake put the video-filter read-out back on screen
   truncated to "10...", because `06`'s column rule is a group whose first
   selector is (0,6,1) against a tidier (0,4,1) replacement.

   **`:is()` is that same group, folded inside one selector, and it is
   worse because the group is invisible in the part you are reading.**
   Every branch of an `:is()` takes the specificity of its STRONGEST
   branch. `05_list_views.css:620` styles dialog primary buttons through
   `:is(#configuration-tabs #settings-container, ..., .modal-body)`: the
   `.modal-body` branch, which reads like one class, carries (2,3,1) --
   two IDs' worth -- and pins every primary button in every modal to
   `--radius-sm !important`. Four `!important` longhands at (0,6,1) lost
   to it silently while the source looked correct on both sides. Never
   put an ID branch in an `:is()` with class branches; use `:where()` for
   the branches meant to stay weak, or write the ID case as its own rule.
   This is only findable with `CSS.getMatchedStylesForNode` (10.1), which
   reports each matching selector's real specificity.
10. **A rule that defers to a feature must name the feature in its
   selector.** `06_scene_player.css` hid the numeric read-out beside every
   video-filter slider because a live-preview swatch chip replaces it. The
   swatch was switched off on 2026-07-28 as unfinished
   (`REFRACT_FILTER_SWATCHES_ENABLED = false`); the CSS that deferred to it
   stayed on, so the Filters tab shipped 13 sliders with no read-out of any
   kind: no number, no chip, an empty 0px column. Keying the hide on the
   class the injection adds (`.refract-has-swatch`) makes the fallback
   automatic in both directions. A feature flag that lives only in JS
   silently desynchronises every rule written in anticipation of it.
11. **Read a third-party control's mechanism off the DOM, not off its
   name.** Stash's partial star looks like a left-anchored clip and is
   not: on a 40 percent star `.filled-star` measures `left: 4.20px,
   width: 5.59px`, a WINDOW onto a region of the glyph. A mask painted on
   that div starts at the div's own left edge, so it drew the star's tip
   inside a window meant to show its middle and every partial star came
   out wrong. Where a control encodes a value geometrically, measure the
   geometry at more than one value before building on it: one full star
   and one empty star both look correct under either theory.
12. **CSS and JS version skew fails silently.** The body-class contract
    (section 5) and the injected scaffolds mean much of the CSS keys on
    classes that JS adds at runtime. Deploy CSS from one build over
    refract.js from another and those rules match nothing: no error, no
    visual break, just rules that quietly stopped existing. A hybrid build
    did exactly this on 2026-08-29. The deploy protocol that prevents it
    (one committed tree, reproducible from a hash) is process and lives in
    CLAUDE.md; the physics fact is recorded here because no review that
    reads source can catch it.
13. **A token and its first consumer are one atomic unit at deploy time,
    whatever the repo says.** `var(--x)` with `--x` undefined is invalid at
    computed-value time: the declaration is DROPPED, not defaulted - no
    warning, no fallback, no layout break. When a consumer of a new token
    deployed ahead of its definition on 2026-08-30, every danger declaration
    in the theme vanished at once and the Delete button rendered as
    plausible-looking plain white text at 9.87:1. The discipline: whoever
    lands a new token deploys the token file FIRST and announces it before
    any lane migrates onto it, and the token file is superset-checked
    against the deployed copy before every deploy - it must carry every
    lane's vocabulary at once, so "my committed tree" is not enough. Nor
    is it the only such file: any file two lanes both define tokens in has
    the same property. The superset check (custom-property names, deployed
    versus candidate) applies to every shared token-defining file, and a
    deploy of one from an unmerged branch is a revert, whatever the intent.
14. **A shorthand with `!important` erases longhands set anywhere else, at any
   specificity.** `background: x !important` resets `background-image` too,
   and a higher-specificity longhand without `!important` still loses. This
   is a different failure from losing the cascade: the rule wins and your
   longhand vanishes silently. When extending a surface where any rule sets a
   shorthand with `!important`, every longhand you set must repeat
   `!important`.
15. **Changing `flex-direction` re-points every inherited alignment
    property.** Alignment is axis-relative: a container that becomes a column
    silently re-purposes `align-items` from vertical to horizontal, and a rule
    written for the old axis (a modal header's `align-items: center`) starts
    doing something else entirely. When you change an axis, re-declare both
    alignment properties explicitly.
16. **Collapsing something Stash sized from a grid track means zeroing the
    MINIMUMS, not just the dimensions.** Stash sizes cards and their images
    off the track they were laid out in, and those minimums outrank a
    `width: 100%` set later. Twice now: collapsed performer cards stuck at
    169px wide because `[data-perf-count="2"]` won, and then the images
    inside the fixed 34px circles carried `min-width: 157.5px`, so
    `object-fit: cover` scaled each photo to cover 157px and the card
    clipped all but the leftmost 34px. Every avatar was an edge sliver of a
    hugely zoomed picture and it looked like a bad crop rather than a
    layout fault. Set `min-width` and `min-height` to 0 on every box down
    to the replaced element.
17. **Below 1200px the panel is not a column, and anything tuned to 338px
    has to say what it does at 1060px.** Three separate things stretched
    when the page stacked: the tab strip's `flex: 1 1 auto` turned six tabs
    into 166 to 181px slabs around 46px of ink; the description ran the
    full pane at about 157 characters a line; and Stash's own header
    ordering flips at exactly 1200px, sending the studio eyebrow below the
    title it labels. A row composed for the column needs a cap, a measure,
    or an explicit order, and the check is to measure at 1600 AND at 1100.
18. **A contrast number is only as good as the ground you measured it
    against, and `backgroundColor` is not the ground.** The page is
    painted with `background-image` gradients over a transparent
    `background-color` (3.1), so
    `getComputedStyle(document.body).backgroundColor` returns
    `rgba(0, 0, 0, 0)`. Parsed for channels that is black, and every
    composite built on it is off by whatever the gradients and the glass
    above them add. Nothing errors, and the numbers look entirely
    ordinary. Sample the rendered pixel instead: screenshot, take the
    modal colour of a blank region of the surface, and composite the
    element's computed `color` onto that. A real ground is not derivable
    from a property read. The one honest tell is a ground colour nobody
    chose; treat an unexpected ground as a broken measurement, not a
    surprising result.
19. **Replaced-element physics.** A border or radius on an element whose
    content does not fill its box frames the box, not the picture:
    `object-fit: contain` plus a border produced a 168px frame around a 94px
    portrait with 29px of dead space each side. And `max-width: 100%` on a
    replaced element inside a content-sized flex parent is circular; remove
    the sizing floor and it collapses, measured at 2x2. Size replaced
    elements from a real constraint, never from each other.
20. **When one selector appears more than once, the rule that wins is
    never the one you are reading.** Three times in one pass: two
    `--ic-grid` blocks where the stale later one drew rings instead of
    squares; a `display: none` on `.count-icon` that a later
    `inline-flex` list had silently killed; and three identical
    `.adv-rating-btn` selectors where the hide sat in the middle, so a
    control meant to be gone stayed on screen and could be clicked. Equal
    specificity is decided by source order alone, which is invisible when
    the blocks are a thousand lines apart and each carries a comment
    arguing for its own value. Before adding a declaration, grep the
    selector across the file; when a block turns out to be dead, delete
    it rather than outvote it, because a fourth rule leaves the same trap
    for the next person. A dead rule with a rationale is worse than no
    rule at all.
19b. **Balanced braces are not a valid CSS file.** A scripted edit that
    appends a paragraph without opening `/*` leaves prose sitting in the
    stylesheet; the parser error-recovers by skipping to the next thing
    it can parse, and what it skips is whatever rule happens to follow.
    Exactly one rule vanished, its neighbours were untouched, and the
    file passed the brace-balance check this project's notes prescribe.
    From outside it looks impossible: the rule is in the file, absent
    from `document.styleSheets`, and everything around it is fine. Count
    `/*` against `*/` as well as `{` against `}` after every scripted
    edit, and treat a rule that is present on disk but missing from the
    parsed sheet as a syntax fault ABOVE it, not a specificity problem
    in it.
20b. **A probe that returns nothing is broken until proven otherwise.**
    `sh.cssRules` throws a SecurityError on a cross-origin stylesheet, so
    a `try/catch` around the whole loop rather than the single access
    kills the entire scan at the first foreign sheet: 0 sheets read,
    0 rules, no error. The same scan must also recurse into grouping
    rules or every `@supports` and `@media` body is invisible. Both
    faults report absence, and absence reads as evidence. This cost a
    reported "gap" on a surface that turned out to be styled correctly
    and deliberately. A working scan of this app walks about 9,700 rules
    across 16 to 17 sheets with 0 skipped; anything far below that is the
    instrument, not the finding.
21. **A diff is not evidence of deletion in a file that gets rewritten in
    place.** `DESIGN_SYSTEM.md` is edited by several lanes, so paragraphs
    get renumbered, reworded and folded into neighbours constantly. A
    line diff calls every one of those a deletion. Checking two lanes'
    additions this way produced nine reported losses of which eight were
    imaginary: a principle that had gained a ruled exception, a rule that
    had been renumbered, a table row folded onto a token, and a ledger
    row another lane had rewritten better than the original. Verify a
    passage still exists by searching the FLATTENED file
    (`tr '\n' ' '`) for two or three independent markers from inside it,
    never by reading a diff and never with a pattern that could span a
    line break. Only content that fails every marker is actually gone --
    which, across both lanes and one whole day, was exactly one rule.
22. **Stash's own performer form writes custom fields whole.** It sends
    the map as `full`, which replaces every key, including keys another
    plugin keeps there and keys written while the form was open. Refract
    writes custom fields only as `partial` (keys added or changed) and
    `remove` (keys deleted), on the Edit page and in the card pictures
    alike, and its own keys (`refract_front`, `refract_back`) are versioned
    JSON that a reader checks before trusting. The same fault exists for
    any list sent whole: the Edit page sent a changed list of aliases or
    tags whole from the copy it opened with, and wrote over an alias added
    elsewhere in the meantime. It now reads the performer fresh on open
    and, at save, lays the user's own additions, removals and renames over
    the list as the server holds it (2026-12-12).
23. **Stash's performer form is not a patch point, so it is replaced
    whole and its parts are borrowed.** `PerformerEditPanel` is not in
    Stash's registry of patchable components (checked on 0.31.1 and on
    Stash's source), and neither is `PerformerCreate`; a plugin route for
    `/performers/new` loses to Stash's own. The New page mounts through
    `ImageInput`, which the form renders and which is patchable, passing
    it straight through everywhere else; the Edit page is a mode of the
    owned performer page. Inside, every input Stash does expose
    (`DateInput`, `CountrySelect`, `TagSelect`, `CustomFieldsInput`,
    `PerformerCard`) is taken from `PluginApi.components` rather than
    rebuilt, so a plugin's patch of one of them still applies, with a
    plain fallback when one is missing.
24. **A list card skips rendering off screen and starts as a 200px
    placeholder.** `03_cards.css` gives every card `content-visibility:
    auto` with `contain-intrinsic-size: auto none auto 200px`, which is a
    large saving on a long grid. A card that is few, always on screen and
    measured on its first frame must opt out (`content-visibility:
    visible; contain-intrinsic-size: none`): the New and Edit pages' card
    sat at 200px for one frame and then grew by about 300px on a phone,
    pushing the tiles under the Save bar (2026-12-12). Cards in Stash's
    slick carousels opted out earlier, because the placeholder made them
    change size as each one scrolled in.
25. **Another plugin's `instead` patch can remount Refract's page on every
    render.** Stash runs plugins in the reverse of the order it lists their
    folders, so a plugin that patches the same component can sit before
    Refract in the chain, and it is handed Refract's function as a new
    Proxy on each render. Rendered as an element type, that reads to React
    as a new component every time: with Stash TV installed the scene page
    was rebuilt on every watch-position save, back on Details with unsaved
    edits gone (forum #225 to #227). Refract's `instead` functions carry a
    mark, and an `after` patch on the same component swaps any element of
    a marked type for one of a type that never changes (`patch-link.ts`,
    one copy per bundle). Patches are registered only while their switch
    is on, so a switched-off surface is not in the chain at all.
26. **`after` patches run against whatever the `instead` chain
    returned.** The home page's override returned an element of its own
    with Stash's page inside, so a plugin that finds
    `.recommendations-container` in that tree to add rows found nothing.
    The override now calls `next` on every render, whatever its switch
    says, which keeps the hook count fixed, and returns Stash's tree
    untouched; Refract owns the rows one level down
    (`FilteredRecommendationRow`), so other plugins' rows land in place
    (forum #219, 2026-11-29).
27. **A picture from another site must be asked for CORS before it is
    drawn on a canvas.** Drawn without asking, it taints the canvas, the
    WebGL upload throws, and the whole grid stops painting (Chrome: an
    exception in the texture upload; Firefox: SecurityError). The grids,
    card backs and home covers ask; a site that refuses fails to load and
    the card draws as it would without that picture. Card pictures picked
    from a link warn about this before saving (6.27).
28. **Firefox draws an SVG that has only a `viewBox` through a 300 by 150
    box.** Stash's default performer silhouettes, the play icon of a scene
    without a file and the country flags are such files, so on every
    canvas card they came out squeezed. `grid/src/svgSize.ts` writes the
    size the `viewBox` implies onto a copy and loads it as a data URL; a
    Blob URL is refused by Stash's image source policy. Only a picture 300
    wide or 150 tall is looked at.
29. **A size taken from the window can switch the page scrollbar on and
    off in a loop.** When a grid's height lands within a scrollbar's width
    of the window, the scrollbar appears, the row narrows, the cards
    shrink, the grid fits, the scrollbar goes, and the cards grow again,
    several times a second. Card sizes are taken from a width that narrows
    at once and widens only past max(20px, the widest page scrollbar seen
    + 2px), the rule Stash applies to the same loop (`grid/src/sizing.ts`,
    2026-11-29). Proposed: anything sized from the window's width takes
    the same rule.

---

## 8. Settled, do not re-litigate

- The tier floor at `v >= 5`.
- The two-column scene page (player right, panel left) and the six-tab strip.
- The glass surface language, the accent token system, and Albert Sans.
- The scene player, its control bar, and the quality/codec panel.
- The scrubber strip beneath the player.
- The card flip exists. How you reach the back is not in question.
- A performer's name and tier chip are never toggleable. A card must always be
  identifiable.
- The card back cannot use `preserve-3d`. `overflow: hidden` is required for
  the rounded corners and the tier ribbon clip, which forces
  `transform-style: flat`. The flip is faked: turn to the edge, swap faces,
  teleport to the mirror edge, finish the turn. Both faces rest at
  `rotateY(0)`.
- The performer band is always expanded. Stash's detail-header collapse is a
  deliberate subtraction on the performer page only (the wrapper hide at
  `08_misc_mid.css`, taking the styled toggle with it): no collapsed-state
  design exists for the band, and none is planned. On the theme's OTHER
  patched pages the stock `.expand-collapse` toggle survives, restyled not
  replaced, and works (measured on studio and tag pages, 2026-08-31).
  User-confirmed 2026-09-01. Extended 2026-09-07 to every OWNED page (the
  pages Refract renders itself through Stash's component override): those
  pages render no `.detail-group`, so the toggle would control nothing;
  they omit it rather than draw a control with no effect (6.22's rule, the
  same reason the scope control is not drawn over two zero counts).
  User-confirmed 2026-09-07.
- `scroll-perf` is gone and is not coming back.
- Refract is dark only (ruled 2026-10-18). Light mode, which shipped from
  1.11.0 to 1.24, is gone with every trace of it. Do not reintroduce a light
  theme, a theme toggle or light-only rules, and do not flag its absence in
  an audit. `REFRACT_RETIRED_KEYS` in `refract.js` purges the old settings
  keys; leave it in place.
- The performer page's card is 340px wide (2026-10-26). Do not shrink it to
  make room in the header.
- New surfaces are drawn by Refract's own bundles through Stash's component
  override, never by patching Stash's DOM, and the list grids are drawn on a
  canvas ("no nodes") while Stash keeps the toolbar, filter, paging and
  selection (2026-09-06, after the 1.24 rollback; P4).
- Settings rows Refract draws use calm names, show their value in a field,
  and edit in place (2026-11-02; 6.6).
- The owned tagger is off by default, and the New performer page searches
  its source on Enter, never on a pause in typing (2026-11-27).
- Plugins that add rows under a performer's name get a slot in a row of its
  own under the aliases (2026-11-29, option A).
- Card pictures are board A: Front and Back tiles that open one crop sheet
  (picked 2026-11-29, built on the user's go 2026-11-30).
- The performer read-out shows penis length and circumcised whenever they
  are filled, for any gender, as Stash's own panel does (2026-12-01).
- The top bar is design H (2026-12-03): Refract draws its own bar on
  desktop; one line, on the left of the hidden zone and opening to the
  right, with a chevron; drag across the line to hide; no folders and no
  edit mode. There is no divider between the library links and the
  plugins. The item menu has "Reset the bar to default". The open chevron
  alone turns accent, with no tinted plate behind it. Multiview's button
  stays as it is, for now.
- Navigation icons are the line set at 22px, the first pick for every icon
  (2026-12-03). Plugin buttons keep their plugins' own icons: the redrawn
  ones were reverted the same day.
- Home row titles have no underline (2026-12-03).
- In the top bar, plugin icons are drawn at an even weight and idle icons
  are quieter (2026-12-08). Rejected the same day: the accent only on the
  current page, no glow, and a solid New. The current page and New keep
  their glow and the accent.
- Refract owns the performer Edit page, the New page's twin: the card on
  the left with the card picture tiles under it, the fields in one sheet
  beside it, Save, Cancel and a change count, and "Use Stash's form
  instead" kept for plugins that hook Stash's form. The tiles left the
  profile for it (2026-12-11).

---

## 9. Known drift

An honest ledger. None of these are emergencies. All of them are places the
system is not being followed, and each is a cheap win for whoever is already in
that file. A ledger without dates becomes a museum: every row carries when it
was logged or ruled on and what triggers a revisit, so this stays a decision
record rather than a list of things everyone has stopped seeing. Rows without
an explicit date were logged at the ledger's creation, 2026-08-27.

| Area | State | Rule |
|---|---|---|
| Type | 301 uses of `var(--fs-*)` against 99 literal sizes, so 75% adoption. The literals cluster at 0.74, 0.66, 0.62, 0.6 and 0.58rem, which is a sub-`--fs-xs` tier the scale does not have. Recounted 2026-12-12 with a plain text count over `css/` (comments included, so not comparable with the figures above): 439 `font-size` declarations on a `--fs-*` token, against 43 bare literals and 35 literals wrapped in the text scale (3.5), where the same count at 2026-10-26 gave 428 against 85. The literals did not go away: the Text size setting wrapped them. The bundles' own sheets are in neither count. | 3.5 |
| Type, second ladder | RESOLVED 2026-08-28: the panel-local scale is gone and every size in the panel is a scale token. Folded as ruled, with two corrections measurement forced. `--sp-value` had no consumers left and was deleted rather than aliased. 21px was promoted by retuning `--fs-xl` (and moving 28px to `--fs-2xl`) rather than adding an eighth step, because both top rungs had zero consumers theme-wide. Measured before and after: 13 size/weight pairs across 9 distinct sizes became 10 across 5. Logged 2026-08-27. | 3.5 |
| Type, sub-scale literals | 31 literal font sizes sit below `--fs-xs` across 16 distinct values from 5.04 to 9.5px, 20 of them clustered in 8.12 to 9.24. The scene panel's own (9.5px tag counts) folded UP to `--fs-xs` rather than down, which removed a size instead of adding a rung, so no `--fs-2xs` was created. Whether the other 30 want one rung or none is a measured pass, not a drive-by. Logged 2026-08-28; revisit with the padding pass. | 3.5 |
| Contrast | RESOLVED 2026-08-30 (ruled and landed the same day): brighten. `.st-tag-caption` and `.st-tag-n` went to alpha 0.42 with the other 19 declarations under the floor, which measured 4.07:1 on the dark panel, clearing the 3:1 secondary floor. Confirmed still in place 2026-12-12. | 3.9 |
| Destructive actions | RULED 2026-08-30: inline delete. 6.5 revised to codify shipped practice - inline destructive actions are legal in edit contexts with the quiet danger recipe (the performer band Delete as built is the reference; string-list compact removes likewise); outside edit contexts the menu law stands. No CSS changed anywhere; the ruling codifies what shipped. REVISED 2026-10-26: entity headers put Delete last in the "..." menu, the band Delete moved there, and the inline allowance narrows to edit forms and compact remove buttons in repeating rows. | 6.5, 6.24 |
| Browser floor | RESOLVED 2026-08-30, ruled baked fallbacks: the documented Chrome 105 floor stands. A token that needs a pre-support fallback falls back to another token; a rule on a known surface bakes the resolved value instead, so 105-110 gets the same pixels as 111+ rather than a silent drop. | 3.1, 7.13 |
| Tag-card heart | RESOLVED 2026-08-30, same day: no defect. The blank captures were a probe artifact - the hover reveal lives on an unclassed ancestor `<a>` at opacity 0, so the element computed visible and topmost while an ancestor kept it unpainted, and the black `fill` was the svg container's inert default (the path carries currentColor and the styled colour reaches it, measured). Method lesson recorded in 10.1. | 10.1 |
| Em dashes | RESOLVED 2026-08-28: 1,091 swept from the shipped source in one mechanical commit (853 in the stylesheets, 236 in refract.js comments, plus two that were live UI strings, one of them a latent crash: `createElement("...")` with the dash as a TAG NAME, saved only by sitting behind a hardcoded-false flag). Zero remain; the `Edit` string-matching trap is gone with them. | 6.21, 7.8 |
| Motion | Tokenized 2026-08-28 in three passes: the canonical five, then near-duplicates, then the 0.25 to 0.35s residue onto a new `--dur-settle` (shifts up to 14%, the one perceptible-in-principle fold; eyeball drawers and reveals). Remaining literals are deliberate: 0.08s micro-flashes and the player idle 1s fade. | 3.7 |
| Radius | 17 hand-written `999px` (24 in `css/` by a plain count on 2026-12-12, the same as at 2026-10-26), plus 2px, 3px, 6px, 8px and 10px literals. 9px is removed from this row: where commented as concentric (inner = outer minus padding) it is computed, correct, and exempt per 3.4; uncommented 9px uses still need their derivation stated or a token. The shared dropdown item's 8px folded to its concentric 6.4px on 2026-10-26 (6.8), and the scope control's `--radius-sm` was ruled correct the same day (6.23). | 3.4 |
| Chips | RESOLVED 2026-10-26: the read-out chips off the recipe folded onto it (`--fill-3` under the glass rim): scene tags and counts, the studio Stash ID pill, and tags in Stash's own entity headers. | 6.7 |
| Surfaces | RESOLVED 2026-08-28: the rogue `backdrop-filter` expressions folded to ladder rungs (the 16px saturate(1.1) pair sat behind 94 to 96 percent opaque fills, so the fold is invisible; 8px went to sm). Live shader count now equals the ladder: nine. | 3.2 |
| Z-index | Values run 0, 1 through 12, then 20, 30, 50, 90, 99, 100, 400, 1050, 1060, 1100, 9999, 10000, each chosen ad hoc. A band map now exists (3.8); nothing has migrated to it yet. 2026-12-12: the top bar's host adds 1029, one under the 1030 that `02_navbar.css` gives Stash's bar, and it is not on the band map; the card picture sheet already reads `--z-overlay`. | 3.8 |
| Spacing | Gaps tokenized 2026-08-28. Padding/margins: histogram drawn 2026-08-30 (1,420 declarations, 69 distinct rem values forming a near-continuum from 0.1 to 1.5; heaviest: 0.5 at 96, 0.85 at 77, 0.4 at 69, 0.6 at 67, 0.7 at 58, 0.55 at 52). DRAFT scale, pending measurement: nine steps sharing the gap values where they coincide (0.25, 0.4, 0.5, 0.75, 1) plus padding-only steps near 0.15, 0.65, 0.85 and 1.25, fold bands capped at 0.075rem (about 1px); sub-7px pixel paddings and negative margins stay literal (optical and layout-special). Naming (unified --space-* vs parallel --pad-*) and every fold direction are stage-2 decisions, made against the live page. Measuring it needs the deploy dir to itself; two lanes cannot measure concurrently. | 3.6 |
| Specificity | 8,268 `!important` declarations (9,448 in `css/` by a plain count on 2026-12-12, from 9,346 at 2026-10-26; the bundles' source sheets hold another 376). Largely unavoidable against Bootstrap, but it means load order and class doubling are the only remaining levers. | 5.2 |
| Type, band labels | The performer band's label rule intends weight 600 (`08_misc_mid` ~7793) but an earlier `font-weight: 500 !important` on `.detail-header .detail-item-title` (~1270) wins, so the whole band runs at 500 - a live 7.20 instance, found when a copied rule and the measured pixels disagreed. The Ascension section header (13_plugins, ascension-reconcile) copies 500 DELIBERATELY to match what is on screen. Fixing the band's weight must take that header with it, or it becomes the only label in the band at a different weight. Logged 2026-09-02. | 3.5, 7.20 |
| Nested tracks | The Ascension stats row (13_plugins, ascension-reconcile) duplicates the performer band's three column-count breakpoints (`08_misc_mid`: 4 at 1400, 3 at 1200, 2 at 820) because a grid nested inside a cell cannot inherit its parent's track. The two must move together: at 420 with them out of step the tiles measured 55px with streak labels clipped and 28px of overflow. Prescribed remedy when either next moves, or at latest when a third consumer appears: the band publishes `--refract-band-cols` at its breakpoints and every nested grid reads it - custom properties inherit where tracks do not, which retires the class, not the instance. The band is the performer lane's; the property lands there. Logged 2026-09-02. | 3.6 |
| Top bar sheet | `topbar/src/bar.css` lives in a shadow root and was ported from `02_navbar.css`, so it carries that sheet's hand-written values with it: `#fff`, white at 0.06, 0.1, 0.12, 0.18 and 0.3, several hand-written `box-shadow` stacks, radii of 2, 3, 5, 8, 10 and 12px beside the tokens, and the `drop-shadow` glows on the hovered, current and New icons that `02_navbar.css` already had (10.3 says no `drop-shadow` on a repeated element). Its context menu's surface is `rgba(28, 28, 32, 0.94)`, not the popover surface of 6.8 (`rgba(20,20,24,0.97)`). Tokens do reach the shadow root (they inherit), so each of these can move onto one. Logged 2026-12-12; revisit when the bar's sheet next changes, and take `02_navbar.css`'s copies with it, since that sheet styles the fallback bar. | 3.2, 3.4, 6.8 |
| Card pictures sheet | `pages-cardpics` writes its own: the "sharp" badge's green (`rgba(46, 125, 91)`), white at 0.06 and 0.08 on the sliders, blacks at 0.35, 0.45, 0.5 and 0.62 for the mask and handles, a `#fff` handle, and 6, 8 and 3px radii. There is no success colour in the tokens for the green to use (success stays Bootstrap's until ruled, `01_tokens.css`). Logged 2026-12-12; revisit with a status-colour pass. | 3.1, 3.4 |

If a sub-`--fs-xs` step is genuinely needed, add it to the scale once rather
than writing `0.62rem` a sixth time.

**Not yet designed at all** (distinct from drift; these have no treatment to
follow yet):

- **Empty states.** No styled "no results" or first-run surface exists;
  Stash's defaults show through. An empty screen is an invitation to act, and
  currently it is nobody's.
- **Loading.** The player spinner is styled; list and grid loading is
  whatever Stash renders. The home rows' empty cards take a Refract card's
  fill, rim and corners, so no Stash blue shows. Nothing more than that: no
  skeleton language exists, and inventing one is a brief-worthy decision, not
  a drive-by.
- **The gallery/image performer popover** is styled to text-names-only as a
  stopgap; true scene-card parity is a tracked TODO in `CLAUDE.md`.

---

## 10. Working method

### 10.1 Measure first, with the harness

`tools/measure` (gitignored, with its own README) is an auth proxy on :9998
forwarding to Stash on :9999 with the ApiKey attached, plus a headless-Chrome
CDP probe that evaluates an expression against the live page and screenshots
it. Run it before and after any panel or CSS change. Prerequisites: node 24 or
newer for the global WebSocket, Chrome, and Stash running on :9999. Start the
proxy with the Bash tool's `run_in_background`; `&` or `nohup` dies with the
shell and the next probe then silently measures a Chrome error page.

What reading the source missed and measuring found, all in one session:

- A scene description rendering 1,838px tall, pushing the tag list to y=2246
  inside an 890px panel, so everything below it was invisible. (Now law in
  6.4: free user text never sets a panel's height.)
- Collapsed cards stuck at 169px because `[data-perf-count="2"]` outranked the
  collapse rules. Height applied, width did not, from the same block.
- 119.81px of dead air from a `justify-content: space-between` inherited from
  outside Refract's own blocks.
- The Advanced Rating trigger rendering no number at all in its complete state,
  which made a "score pill" design wrong before it was drawn.

And in the session that folded the panel's type scale, all four of these,
none of which is visible in the source either:

- A comment asserting a fix that had not worked. The tab strip's 4px padding
  was documented as the cure for the seven-tab overflow; simulated, it had
  reduced that overflow from 38px to 17px and left Edit behind a scroll.
  **A comment is a claim, and an old claim is measurable.**
- Arithmetic predicting an overflow that could not happen. Raising the tab
  size looked like +4.9px of text against zero slack; measured, the six-tab
  case did not move at all, because `flex: 1 1 auto` had already stretched
  the items past max-content. Predicting a flex layout by adding up widths
  is guessing with extra steps.
- A rule that shipped, was correctly written, and matched nothing on screen:
  Stash hangs a `.badge` inside some tab labels that Refract had never
  selected, so it inherited Bootstrap's `font-size: 75%` and rendered at
  8.4px, a size arrived at by multiplication and belonging to no scale.
- A hierarchy inversion invisible to the eye but obvious to a sort. Ranking
  every element by chroma put the two disclosure links (162) above the
  studio eyebrow and the active tab (120), so the panel's quietest
  affordances were its loudest objects. **Rank a surface by saturation the
  way you rank it by size; P1 and P3 are both testable that way.**

None of those were visible in the CSS.

Two process rules the harness sessions earned:

- **Measure a fresh document.** A page that loaded before the edit measures
  the old CSS; two wrong conclusions in one session came from exactly this,
  including a fix declared failed that had worked. Reload, then measure.
- **A probe that returns nothing is broken until proven otherwise.**
  `cssRules` throws a SecurityError on a cross-origin sheet, so a try/catch
  around the scan LOOP rather than the single access kills the whole scan at
  the first foreign sheet: zero sheets, zero rules, no error. The same scan
  must recurse into grouping rules or every `@supports` and `@media` body is
  invisible. Both faults report absence, and absence reads as evidence - one
  cost a reported gap on a surface that was styled correctly. Calibration: a
  working scan of this app walks roughly 9,700 rules across 16 to 17 sheets;
  far below that is the instrument, not the finding.
- **A diff is not evidence of deletion in a file that is rewritten in
  place.** Several lanes renumber, reword and fold this file's paragraphs
  constantly, and a line diff calls every one of those a deletion: two lanes
  reported nine losses from diffs in one day and eight were imaginary (the
  ninth was 7.18). Verify a passage still exists by searching the FLATTENED
  current file for two or three independent markers from inside it - never
  from a diff, and never with a pattern that could span a line break.
- **A blank capture with clean computed values means an ancestor.**
  `opacity` on an ancestor appears in none of the element's own numbers: the
  element computes visible, non-zero, unclipped, and `elementsFromPoint`
  still reports it topmost, while it paints nothing. When a capture comes
  back blank and every property says it should not, walk the ancestor chain
  for opacity before touching anything else. Four captures and two wrong
  conclusions were spent learning this on the tag-card heart.
- **Measure a deployed, committed build.** The harness measures whatever is
  in the plugin directory, not what is in your tree, and with parallel lanes
  that directory can hold a hybrid (one lane's CSS over another's JS). A
  hybrid measures perfectly plausibly while rules keyed on JS-added classes
  match nothing (section 7 rule 12). Before measuring: re-deploy your own
  build, from a committed tree, so the numbers are attributable to a hash.
- **Re-laying out a surface means hunting its old rules first.** In a
  numbered cascade, stale rules for the superseded layout in a
  higher-numbered file do not error; they win. A morning's row-layout rules
  overrode the afternoon's grid from a later file, and the change "would not
  take" through several edits. Before re-laying out a surface, grep every
  numbered file for that surface's selectors and delete what the new layout
  supersedes.

### 10.2 The brief format

Refract's design work runs through briefs, and the format has earned its keep.
A brief that changes a surface has ten sections:

1. **What this is.** Written for someone who has never seen Stash.
2. **The job.** What is in scope, in one paragraph, including whether
   rearranging or removing elements is allowed.
3. **What it is today, measured.** Real numbers off the live instance:
   dimensions, element counts, font size and weight pairs, percentages of the
   available space. This section does most of the work.
4. **The worst part, specifically.** Name it, and say why.
5. **Data available, free.** What is already in the DOM or one GraphQL field
   away, so directions can be ambitious without inventing plumbing. Confirm
   against returned data, not the schema: a field existing in the type is not
   the same as a live query returning it filled. One mockup showed a count
   the type does not carry at all, and the substitute field existed but came
   back empty for every result tested.
6. **Hard constraints.** Only things that have actually caused a bug.
7. **Settled, not open.** So a direction does not spend itself on ground that
   is already decided.
8. **Candidate directions.** Explicitly observations, not a specification. A
   better idea covering the same ground is the preferred outcome.
9. **What good looks like.** Testable statements, not adjectives.
10. **Deliverable.** Which files, and what evidence of before and after.

### 10.3 Review checklist

Before a design ships:

- [ ] Reads correctly in all eight accents, and depends on none of them.
- [ ] Readable in lite mode, with no low-alpha surface left unpinned.
- [ ] Defined behaviour under `prefers-reduced-motion` and
      `prefers-reduced-transparency`.
- [ ] Survives at the stacked or narrow width, not just the design width, and
      on phones coexists with the bottom dock rather than fighting it.
- [ ] Focus is visible on every interactive element, using the house ring
      (6.6), not the browser default and not nothing. Count the controls and
      count the rings: the scene panel had 39 controls, 251 rules in the
      document mentioning `:focus`, and not one of them matching. Where a
      surface sets `box-shadow: none !important` on its controls, 6.6's
      shadow ring cannot work and the ring has to be an `outline`.
      **Measuring this needs the harness set up for it**: a headless page is
      not focused, so `.focus()` does nothing and nothing matches `:focus`,
      which is indistinguishable from a missing style; and Chrome only
      matches `:focus-visible` after the page has seen a real keyboard
      event. `probe.js` enables focus emulation always and presses Tab under
      `PROBE_KEYBOARD=1`.
- [ ] Survives every third-party plugin element being absent.
- [ ] No React node relocated; every click still lands on Stash's element.
- [ ] Every size comes from the type scale, and the surface has six or seven
      size/weight pairs, not twenty.
- [ ] Every blur comes from the ladder; no new `backdrop-filter` expression.
- [ ] Every shadow comes from a token.
- [ ] No `filter: drop-shadow` on a repeated element.
- [ ] Nothing Stash could do before has become impossible.
- [ ] Rows centred on cap height, checked in rendered pixels rather than by
      `getBoundingClientRect` alone.
- [ ] **The computed style matches the intent, not just that the rule
      shipped.** A correct rule that lost the cascade (specificity, source
      order, an attribute selector outranking it) is indistinguishable from no
      rule, and three of four failures in one measured session were exactly
      this. Check `getComputedStyle` or the harness, per property changed.
- [ ] Before and after measured on the live instance with the harness, with
      screenshots, from a freshly loaded document.
- [ ] If the change touched the canvas artboards:
      `node design-system/lint.mjs` passes. The bible is measured against its
      own laws by tool, not by eye.

Proposed additions (not yet ruled), from what 1.25 to 1.27 broke or
nearly broke:

- [ ] Read in Largest text size (3.5) as well as Standard: nothing that
      clips to one line loses the part that carries the meaning.
- [ ] On a surface a bundle draws: it goes quiet in lite by its own rule
      (5.2), and with its switch off Stash's own component still reads
      correctly under the theme's CSS (5.6).
- [ ] Anything that writes to Stash sends only what the user changed,
      writes custom fields as `partial` and `remove`, and lays list
      changes over the list as stored (7.22).
- [ ] Anything on a canvas has been looked at in Firefox, and with a
      picture from another site (7.27, 7.28).
- [ ] The fault the change fixes has a smoke check that failed before it
      and passes after (10.4).

### 10.4 Tests and the ship gate

Built from 2026-12-09, under `tests/` (none of it ships). The details are in
`tests/README.md`; what follows is what a designer needs to know.

- **The smoke suite** starts its own throwaway Stash on a made-up
  library, installs Refract and fake plugins into it, and drives
  headless Chromium and Firefox through the pages and features that have
  broken before, at 1600x1000 and at a 390x844 phone. It never touches
  the real Stash or a real library: every picture and clip in it is drawn
  from test patterns and every name is invented. The fakes keep the
  plugin rules honest: one plugin adds a drop-down and a toggle to
  Stash's top bar; one patches Stash's `DateInput`, which proves the Edit
  page borrows rather than rebuilds it (7.23); one breaks the rules on
  purpose, as real plugins have (an `instead` patch that never calls the
  rest of the chain, the scene page remounted every 3 seconds, a button
  put into the navbar by hand); and a fake scraper and stash-box feed the
  New and Edit pages' fills.
- **Pages cannot write.** Every page loads behind a guard that refuses
  every mutation except saving Refract's own settings. A check that must
  save (the Edit page's) makes its own throwaway performer and is given a
  permit for exactly one mutation on it.
- **A check fails for more than its own test**: a console error or
  uncaught exception, a refused write, an error Refract caught and carried
  on from (each `try/catch` around page work records to
  `window.__refractErrors`, and the allowed list is empty), or more than
  two "ResizeObserver loop" reports on one page (7.29).
- **Unit tests** (`node --test`) cover the small pure parts: the top bar's
  saved order and icon weights, the card-picture maths, the Edit page's
  field diff and list rebase, and the guard itself.
- **The ship gate.** Pushing `main` publishes Refract to every user, so a
  push to `main` needs a recorded pass for that exact commit.
  `node tests/gate.mjs`, run in a clean checkout of the commit, runs the
  unit tests and then the smoke suite with retries off, Chromium and then
  Firefox, and records a pass only when nothing failed and nothing was
  flaky (`.git/refract-gate/<commit>.json`). The pre-push hook
  (`tests/hooks/pre-push`, installed once per clone with
  `sh tests/install-hooks.sh`) refuses a push to `main` without one.
  `REFRACT_GATE_SKIP="<reason>"` lets one push through and logs it; it is
  only for when the user has said so.
- **A fault becomes a check.** Each check is named for what it proves
  (`edit/card-holds-still`, `topbar/menu-reset`). A check written with a
  fix is shown to fail on the commit before it and pass after, as
  `edit/card-holds-still` did on all four browser and screen pairs. The
  suite measures behaviour; it does not replace the harness (10.1) for
  how a surface looks.
