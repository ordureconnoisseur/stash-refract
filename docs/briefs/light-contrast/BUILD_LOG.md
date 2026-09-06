# light-contrast

Three light-mode contrast faults in the theme's own stylesheets, found by
the owned-page lanes and fixed here with measurement. Branch
`light-contrast` off `entity-pages`, worktree
`Projects\stash-refract-lightfix`.

## What the lanes reported, and where the faults actually were

Both handoffs named a file, and both named the wrong one. The rules that
paint these elements were found by matching every rule in the live
document against the element itself, not by reading the source.

| Reported | Measured source |
|---|---|
| `08_misc_mid.css`, studio and tag card caption links | `04_filters.css` for the studio caption, `08_misc_mid.css` for the tag count |
| `07_scene_details.css` / `09_buttons.css`, count value and tier chip | `14_light.css` for both |

Neither report was careless. The theme is a numbered cascade and the
declaration that wins is rarely the one nearest the component; the
studio caption's ink comes from a global `a` rule eleven files away, and
the scene panel's two come from the light stylesheet rather than from
the panel's own.

## Method

`tools/measure` against the live PC Stash. The theme deploy directory
holds the 1.25 ship candidate and was **not** written to: the candidate
CSS was injected as a `<style>` from the probe expression and every run
carried the write guard, so nothing shared was touched and no settings
mutation reached the server.

Probe port 9235 (9223 was held by another lane), `PROBE_LANE=light-contrast`.

Three things about the instrument are worth recording, because each one
produced a plausible wrong answer before it was fixed.

**A style-rule scan that finds nothing is broken, not empty.** The first
rule hunt walked 11,164 rules across 24 sheets, a healthy figure by the
README's calibration, and reported that NOT ONE rule set `color` on the
studio caption link, whose colour was plainly set by something. The scan
was shaped `if (r.cssRules) { recurse; continue; }`, which is the
grouping-rule recursion 10.1 asks for. In current Chrome a
`CSSStyleRule` ALSO carries a `.cssRules` property, for nested CSS, so
that branch skipped every style rule in the document and recursed into
its empty nesting list. It reported absence, and absence read as
evidence. Process the rule's own `selectorText` FIRST, then recurse.

**Contrast has to be sampled from the pixels here, and the computed
backdrop is not a substitute.** The scene panel's chips are painted with
`linear-gradient`, so `getComputedStyle().backgroundColor` reads
`transparent` and a walk up the ancestors composites to `rgb(0,0,0)` or
`rgb(255,255,255)` and reports 1.00:1 for elements that are perfectly
legible. Every number below is the declared ink composited over a ground
read out of the rendered PNG.

**The ink core is directional or the artwork rows lie.** Taking "the
pixel furthest in luminance from the ground" as the ink picks the black
text-shadow under white text, so the scene-card studio overlay came back
at 17:1 when the white glyph on its light thumbnail is nearer 1.2:1. The
sample is now constrained to the side of the ground the declared ink is
on.

**And the build moved under the run.** The first patched pass measured
build `3d8a574d09a6` against a baseline taken on `88b3b5e90f23`: the
overseer deployed twice while this lane was measuring. Baseline and
patched were re-run back to back on one build rather than compared
across two.

The first patched pass also reported `patched=false` on every row,
with numbers identical to the baseline. A prescript `<style>` is
appended before Stash appends the plugin sheets, so an
equal-specificity candidate loses to `14_light.css` and the run
silently describes the unpatched page. Injecting from the expression
instead puts the candidate last, which is where the real edits sit in
the cascade. The only tell was the flag; without it this log would have
reported three fixes that did nothing.

One more, and it is the reason the tag row was nearly reported wrong.
The tag count link declares `transition: color var(--dur-fast)`, so a
candidate injected at measurement time ANIMATES to its new colour. Two
frames later the sample read `rgba(158,78,233)` and 4.41:1, a plausible
near-miss against a 4.5 floor, for a link whose settled ink is
`rgb(81,28,129)` at 11.26. It was a frame, not a colour. The injector
settles 900ms now.

And `getComputedStyle` serialises a `color-mix` as `oklab(...)`, so
pulling the numbers out of the string reads three oklab components as an
rgb triple and reported 20.79:1. Colours are resolved through a canvas.

## Measurements

Build `3d8a574d09a6`, purple preset, 1600x1000, ground sampled from the
rendered PNG in every row. Baseline and patched were run back to back on
the one build.

### Fault 1a, the studio and marker caption links

`04_filters.css`. The theme's base link ink was a literal
`rgba(255,255,255,0.85)` with no light counterpart, so every plain link
with no more specific rule of its own rendered white on white. 3.1 rule
4: white is not ink, `--fg-rgb` is.

| Element | Light before | Light after | Dark before | Dark after |
|---|---|---|---|---|
| studio card caption link | 1.01 | **14.94** | 12.18 | 12.21 |
| studio card child link | 1.01 | **14.94** | 12.42 | 12.45 |
| marker card title link | 1.01 | **15.04** | 12.54 | 12.57 |

Two of the studio cards measured a ground SHARE of 1.00 before the fix:
not one pixel in the text box differed from the background, so the
glyphs did not exist on screen. `rgba(var(--fg-rgb), 0.85)` is
byte-identical in dark, and the dark columns are the same number twice
(the 0.03 is the 8-bit alpha round trip in the colour resolver).

Enumerated before it was flipped, because a global `a` rule cannot be
changed on the strength of the two pages that showed the fault. Every
element in light mode taking its ink from that rule, across twelve
routes: 31 studio caption links, 24 marker titles, 4 scene-card studio
overlays. Only the overlays sit on artwork, and they are the only ones
carrying a text-shadow, which is exactly the tell 3.1 rule 4 names. They
keep the light ink, by an exception carrying the same `:not()` chain:
each `:not()` takes its argument's specificity, so the base rule is five
classes and the readable three-class carve-out LOST to it. The first
attempt left the overlay black on a light thumbnail at 1.17:1 and looked
correct in the source.

### Fault 1b, the tag card count link

`08_misc_mid.css`, with its hover partner in `14_light.css`. Not the
same fault as 1a despite the handoff describing it that way: this one
was `--accent-bright`, which 3.1 rule 5 puts at 2.28 to 3.96 in light.
The count is the only place the number appears, so it owes 4.5.

| Element | Light before | Light after | Dark before | Dark after |
|---|---|---|---|---|
| tag parent count link | 3.92 | **11.36** | 6.45 | 6.45 |
| tag sub count link | 3.89 | **11.26** | 6.38 | 6.38 |

`--accent-ink` resolves to `--accent-bright` in dark, so dark is
identical. Resolved and measured across all eight presets on the card
ground, it lands **8.22 to 11.26**, worst case green:

| | orange | blue | pink | red | yellow | purple | green | teal |
|---|---|---|---|---|---|---|---|---|
| `--accent-ink` on the card | 8.75 | 11.01 | 10.42 | 10.69 | 10.56 | 11.26 | 8.22 | 9.02 |

The hover was `--accent-light`, a pale FILL tint in light (1.32 to 1.90)
and the same rule-5 trap one line down. Its light partner darkens rather
than brightens, which is both how light mode reads emphasis and the only
direction that cannot fail a floor: strictly darker than `--accent-ink`
is strictly more contrast than the resting state, whatever the preset.

### Fault 2, the count value beside the play and O counters

`14_light.css`. One declaration was doing two jobs. The accent tint at
0.7 alpha is right for the counter's icon, a mark owing 3.0; it is not
right for the number, which owes 4.5 and is diluted toward its own
ground at that alpha.

| Element | Light before | Light after | Dark before | Dark after |
|---|---|---|---|---|
| count value, unrated scene | 2.82 | **13.54** | 9.49 | 9.52 |
| count value, gold scene | 2.82 | **13.54** | 9.49 | 9.52 |
| count value, low-rated scene | 2.82 | **13.54** | 9.49 | 9.52 |

10.08px at weight 600, so 4.5 and not the large-text exemption. Light
takes `var(--text)`, which is what dark already paints it, so this is
parity rather than a new decision; the icon keeps its tint in a rule of
its own.

`.count-value` **is the button**, not a span inside it: the live element
is `button.minimal.count-value.btn.btn-secondary`. So the accent rule
matches the number directly at (0,7,2) rather than reaching it by
inheritance, and the obvious `.count-value` rule is a class short and
loses. The first patched pass reported 2.82 unchanged with the candidate
provably live. Found by matching every rule in the document against the
element, not by counting classes in the source.

### Fault 3, the tier chip label

`14_light.css`. The two cases the tier palette does not cover: rated
below the 5.0 tier floor, and not rated at all. On an unrated chip the
value is hidden, so the word is the only thing that says so.

| Element | Light before | Light after | Dark before | Dark after |
|---|---|---|---|---|
| tier chip label, unrated | 3.23 | **4.66** | 3.38 | 3.38 |
| tier chip label, untiered but rated | 4.49 | **5.73** | 4.64 | 4.63 |
| tier chip label, gold (already correct) | 5.61 | 5.60 | 6.52 | 6.51 |

Both were literal blacks; they are on `--fg-rgb` now, matching the dark
rule they partner (`07`, `rgba(var(--fg-rgb), 0.42)`). The
quieter-when-unrated ordering the design intends is preserved, both
sides of it now above the floor.

The second row was not in the handoff. It is the adjacent declaration
for the same element on the same ground, and 4.49 is under 4.5, so it
was fixed in the same stroke rather than left sitting beside a fix.

## Two things measured and NOT fixed here

**The unrated tier chip label is 3.38 in DARK.** Same element, same
role, same 4.5 floor, and the brief for this lane says light only and
dark unchanged, so dark was left exactly as it was. It is a real
shortfall and it belongs to whoever owns `07`: either raise it, or list
it in the drift ledger as a deliberate subordination with its reason,
which is the only other thing 3.9 allows.

**The scene-card studio overlay is 1.05 to 3.87 on artwork, in BOTH
modes.** White text on a thumbnail, so the number moves with whatever
the picture happens to be under it: measured 1.05 and 1.63 on two light
thumbnails, 1.86 and 3.87 on two dark ones. This lane deliberately kept
that text white, because artwork is not a mode ground, and the fix is
not an ink change at all: it is a scrim or a stronger shadow under the
text. Reported, not touched.

## Screenshots

`shots/`, before and after at 1600x1000, light unless the name says
otherwise.

| File | Shows |
|---|---|
| `studios-light-before.png` / `-after.png` | fault 1a: the caption reading "Part of" with the studio name missing, then present |
| `tags-light-before.png` / `-after.png` | fault 1b: the count link at `--accent-bright`, then at `--accent-ink` |
| `markers-light-before.png` / `-after.png` | fault 1a on the marker card titles |
| `scene-unrated-light-before.png` / `-after.png` | faults 2 and 3: the count values and the unrated chip label |
| `scene-low-light-before.png` / `-after.png` | fault 3, the untiered-but-rated chip label |
| `scene-unrated-dark-before.png` / `-after.png` | the dark parity check: nothing moves |
