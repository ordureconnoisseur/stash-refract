# Owned-surface review template

You are reviewing a surface you did not build, on the deployed 1.25.0
candidate (the theme's deploy dir `C:\Users\ethork\.stash\plugins\refract\`,
served by the local Stash behind the auth proxy at http://localhost:9998).
You change nothing in the repo except your own report; you deploy nothing;
you write nothing to any database.

Read first: `CLAUDE.md`, `DESIGN_SYSTEM.md` (in full: sections 2, 3, 6 and
10.3 are the review checklist), the surface's own build log and map under
`docs/briefs/<lane>/`, and `docs/briefs/regressions/HIDDEN_INVENTORY.md`.
Load the `frontend-design` skill.

## Rig

- Your own probe port (named in your prompt): copy `tools/measure/probe.js`
  and `stamped.sh` into a scratch dir of yours, change 9223 to your port in
  both, run only through your copy. `PROBE_LANE=<lane>`. Kill only PIDs your
  own run spawned. The auth proxy on :9998 must be up (curl it; if down start
  `tools/measure/authproxy.js` in the BACKGROUND with STASH_KEY from
  `C:\Users\ethork\.claude\projects\C--Users-ethork\memory\reference_stash_api_keys.md`).
- Every run carries the write guard
  `C:\Users\ethork\AppData\Local\Temp\claude\C--Users-ethork\968345e0-69a4-4b11-a193-918738370372\scratchpad\pre-guard.js`
  (settings syncs and entity mutations over fetch and XHR are swallowed and
  counted) and an error capture
  (`scratchpad\pre-errs.js`) and a console capture (`scratchpad\pre-logs.js`).
- Seed the surface's switch explicitly in a prescript every run
  (`localStorage.setItem("<key>", "1")` for the owned version, `"0"` for the
  theme's); never rely on a default, probe profiles carry values between
  runs. After your runs, confirm `{ configuration { ui } }` on the server
  holds no preview key; if it does, say so and remove it.
- A synthetic MouseEvent does not set `:hover`; hover-dependent rules need a
  real pointer move (`Input.dispatchMouseEvent` through CDP). If your probe
  copy cannot, say which hover states you could not exercise.
- Compare against the THEME's version of the same surface (switch off) for
  the same entity, and against Stash's stock page where the inventory
  question needs it.

## What to do

1. **Click-through.** Every control and transition on the surface, owned
   version, with a visibility snapshot after each step (what appeared, what
   disappeared, focus, URL, body classes, errors). Include: navigation in and
   out (leave the route, come back, browser back), the edit hand-off and
   return, every tab, every menu, every disclosure, selection mode where the
   surface has it, keyboard (Tab order, Enter, Escape, arrows), resize across
   1440 / 968 / 807 / 600 / 390, dark and light, reduced motion, lite mode,
   and the sparse entity (no image, no rating, no relations).
2. **Design review** against the bible: the review checklist in 10.3, the
   type ladder, the chip and tab recipes, the eyebrow, contrast from rendered
   pixels, the 44px touch floor, the empty and failed states in 6.22, the
   voice in 6.21 (sentence case, no jargon, no em dashes). Compare with the
   theme's version: every difference is either a documented decision in the
   build log or a finding.
3. **Inventory.** Everything Stash's stock page shows must be reachable on
   the owned surface or documented as replaced or switched. List anything
   missing.
4. **Stability.** Reload five times cold; navigate away and back five times;
   flip the switch mid-session; open two surfaces' switches at once (for
   example the owned performer page with the WebGL scene grid on its Scenes
   tab). Anything that throws, unmounts React, leaves nodes behind, or
   differs between loads is a finding.

## Report

`docs/briefs/<lane>/REVIEW.md`, committed on a branch `review-<lane>` from
`entity-pages` (create your own worktree for it; the report is the only
file you add). Structure:

1. Verdict in three sentences: is this switch safe to offer users as a
   preview, and what would embarrass the author first.
2. Findings ranked by how often a user would hit them. For each: the exact
   steps, width and mode, what happened, what should happen, the bible rule
   or Stash behaviour it violates, and whether the fix is design or build.
3. What passed, briefly, so the fix lane does not re-verify it.
4. What you could not exercise and why.

No em dashes, no emojis, no Claude attribution. Final message: the verdict
and the ranked findings.

## Round 2 and later

You are reviewing a build the fix lanes have already been through once.
Read the previous round's `REVIEW.md` for your surface and the fix lane's
`BUILD_LOG.md` (named in your prompt) before the rig is up. Then:

1. **Re-verify every previous finding** on the deployed build, by the
   review's own steps and numbers, and say for each one closed, still open,
   or regressed elsewhere. A fix lane's own measurement is a claim until a
   reviewer who did not write it reads the same number.
2. **The full click-through again**, not a spot check: a fix that moved a
   control moved the tab order, the hit layer and the hover states with it.
3. **The open ledger** (`docs/briefs/owned-pages/LEDGER.md`): confirm each
   row that names your surface is still true, and add anything you find
   that belongs there rather than in a fix.

Report format is unchanged. Rank re-opened findings first.
