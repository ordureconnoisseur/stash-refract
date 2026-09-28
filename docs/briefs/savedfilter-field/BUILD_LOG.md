# savedfilter-field lane

The saved-filter name field in the filter sheet had a blue-grey fill.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-sffield` |
| Branch | `savedfilter-field` from `entity-pages` at 8f630f7 |
| Probe port | 9253, `PROBE_LANE=savedfilter-field` |
| Prescript | `scratchpad\pre-all.js` (errors, console, write guard), passed as the one extra prescript to `stamped.sh`; light runs add `stamped.sh`'s own `entity/pre-light.js` |
| Live Stash | `refract` build fingerprint 5eabd4cae8c7, purple accent |
| Dev plugin | none. The fix was tested by inserting the two rules into the theme's own stylesheet in `document.styleSheets`, directly after the `.form-control::placeholder` rule they follow in the file (index 379 of `refract/css`, 9,337 rules walked) |

All runs 1440x900, `PROBE_SCROLLBARS=1`, `PROBE_NO_MOBILE=1`, real
pointer: a click on the Filters tab, a click on the Saved filters and
Studios disclosures, a real move over each field for hover, a real
click in each field for focus, the pointer parked off the sheet before
each read.

## 1. Cause

Stash renders the field as
`FormControl className="bg-secondary text-white border-secondary saved-filter-search-input"`
(`SavedFilterList.tsx`). Bootstrap's three utilities are `!important`;
the theme's `.form-control` recipe in `04_filters.css` is not. The
cascade read off the live element:

| property | winner before | value |
|---|---|---|
| background-color | `.bg-secondary` (Bootstrap) | `rgb(57, 75, 89) !important` |
| border-color | `.border-secondary` (Bootstrap) | `rgb(57, 75, 89) !important` |
| color | `.text-white` (Bootstrap) | `rgb(255, 255, 255) !important` |
| box-shadow on focus | theme recipe | already correct |
| placeholder colour | theme recipe | already correct |

Not a focus state, not autofocus (Stash focuses the sheet's top
Search field on open, not this one), not a light-mode or `14_light`
leak, not script. The Studios field is `clearable-text-field
form-control` with no utilities, so the recipe wins there.

## 2. Fix

`css/04_filters.css`, two rules after the recipe's placeholder rule:
the three contested properties at `!important` (beating the three
Bootstrap utilities named in the comment), values taken from the
recipe itself (`--fill-2`, `--glass-border`, `--text`; focus
`rgba(255,255,255,0.06)`, `--accent-glow`, `--text`). Scoped to
`.form-control.saved-filter-search-input.bg-secondary`, a class only
this field carries. No hover rule: the recipe has none and the Search
fields read identical at rest and under the pointer. Braces 211/211.

## 3. Before and after, saved-filter field

| state | mode | before (bg / border / text) | after | Studios Search field, same state |
|---|---|---|---|---|
| rest | dark | `rgb(57,75,89)` / `rgb(57,75,89)` / `rgb(255,255,255)` | `rgba(255,255,255,0.04)` / `rgba(255,255,255,0.12)` / `rgba(255,255,255,0.92)` | same as after |
| hover | dark | as rest | as rest | same as after |
| focus | dark | `rgb(57,75,89)` / `rgb(57,75,89)` / `rgb(255,255,255)`, ring `rgba(168,85,247,0.1) 0 0 0 3px` | `rgba(255,255,255,0.06)` / `rgba(168,85,247,0.28)` / `rgba(255,255,255,0.92)`, same ring | same as after |
| rest | light | `rgb(57,75,89)` / `rgb(57,75,89)` / `rgb(255,255,255)` | `rgba(0,0,0,0.055)` / `rgba(0,0,0,0.1)` / `rgba(0,0,0,0.88)` | same as after |
| hover | light | as rest | as rest | same as after |
| focus | light | `rgb(57,75,89)` / `rgb(57,75,89)` / `rgb(255,255,255)`, ring `rgba(147,51,234,0.1) 0 0 0 3px` | `rgba(255,255,255,0.06)` / `rgba(147,51,234,0.18)` / `rgba(0,0,0,0.88)`, same ring | same as after |

Placeholder `rgba(255,255,255,0.55)` dark and `rgba(0,0,0,0.65)` light,
before and after, equal to the Studios field.

Checked mechanically over 11 computed properties (fill, image, border,
radius, shadow, colour, placeholder colour, outline, font, padding,
transition): the saved-filter field after the fix differs from the
reference field in the same state in **0 of 110** comparisons across
`/scenes` and `/performers`, dark and light (on `/performers`, which
has no Studios section, the reference is the sheet's top Search
field). The Studios field and the top Search field changed in **0 of
330** values between the before and after runs.

## 4. The other inputs

| input | classes | tinted before? | after |
|---|---|---|---|
| sheet top Search | `clearable-text-field form-control` | no | unchanged |
| sheet section Search (Studios, Performers, Tags) | same | no | unchanged |
| Save filter dialog name field | `bg-secondary text-white border-secondary form-control` | no: the modal recipe (`.modal-body .form-control`, 0,3,1 `!important`) beats the utilities | unchanged, 10 of 10 values equal at rest and focus |
| toolbar saved-filter menu name field | `bg-secondary text-white border-secondary form-control` | no: `[data-stash-filter] input` makes it transparent with muted text | not touched |

`input.bg-secondary` in the document with the sheet open and the
dialog up: exactly those two plus the toolbar menu's, nothing else.
The Set as default confirmation has no input. Nothing was saved: the
dialog was opened and read, never submitted.

## 5. Observation, not this lane's

The recipe's focus fill is the literal `rgba(255, 255, 255, 0.06)` in
both modes, so every focused field in light goes slightly lighter
rather than darker. The saved-filter field now does the same thing the
Search fields do, which is what was asked; a light partner for the
recipe's focus fill would be a recipe change for the foundations lane.

## 6. Server state

Every run carried the write guard; 1 swallowed write per run (Stash's
own boot sync). Server `refract.lightMode` still `0` after all runs.
No dev plugin was created, so no `reloadPlugins` was needed. No
deploy.

## Shots

`shots/{pre,post}-scenes-{dark,light}-rest.png`,
`shots/{pre,post}-scenes-{dark,light}-focus-sf.png`,
`shots/post-scenes-{dark,light}-focus-studios.png` (the reference
state), `shots/{pre,post}-performers-{dark,light}-rest.png`,
`shots/post-save-dialog-focus.png`.
