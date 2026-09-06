# Studio page fixes: build log

The lane that answers the studio page review
(`docs/briefs/owned-studio/REVIEW.md`, reviewer branch `review-studio`,
commit 303b45f). Worktree `Projects\stash-refract-studiofix`, branch
`studio-fixes`, off `entity-pages` at 51ecea9.

## Rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 / 4de2351e |
| Theme build beside the bundle | deploy fingerprint `af8f76128f0d`, `4cfc936`, never written from this lane |
| Bundle measured | this lane's own dev plugin, `C:\Users\ethork\.stash\plugins\refract-studio-dev\` |
| Probe | private copy of `probe.js` + `stamped.sh` on port 9249, `PROBE_LANE=studio-fixes` |
| Guards on every run | `pre-guard.js` extended with `studioUpdate`, `studioDestroy`, `studioCreate`, `metadataAutoTag`, `saveFilter`, `setDefaultFilter`; `pre-errs.js`; `pre-logs.js` (level-tagged) |
| Seeds | `refract.ownStudioPage` only, set explicitly per run, `refract.studioPageDevMount` removed from localStorage in the same prescript |

**The theme's deployed copy of this bundle is loaded beside the lane's.**
`refract.yml` in the deploy dir lists `pages-studio/dist/refract-studio.js`,
so on every run there are two registrations of each patch point. The
lane's is the outer one (it registers later), so the lane's build decides
what happens and the theme's copy is only ever reached as `next`, which
with the fixes below it never is. The deploy fingerprint `stamped.sh`
prints is the THEME's, not this bundle's; the bundle hash is printed by
`deploy-dev.sh` and is quoted per phase here.

The server UI config held no `refract.ownStudioPage` and no other preview
key at the start of this lane (checked with `{ configuration { ui } }`,
the `refract` object), and the review's note about one being there no
longer applies.

---

## F1. The switch is inert on every released Stash

`3f0f0f0` (see below for the real hash)

**The ruling.** The details-panel door is a legitimate component
override, not a development detour, and it becomes the shipping mount
wherever `StudioPage` is not a patch point.

**What changed.**

- `refract.studioPageDevMount` is gone: the key, `devMountEnabled()`, the
  gate in `StudioPanelHost`, and the seed line in the dev plugin. No user
  interface ever wrote it, which is what made the switch inert. It was
  not kept for development either, because it could not have shown
  anything: where `StudioPage` IS patchable our override holds the route
  and Stash never renders `StudioDetailsPanel` at all, so forcing that
  door there is a no-op.
- The panel host now stands down on one registry read,
  `stashComponent("StudioPage")`, taken at render on a studio page, which
  is the one moment the Studios chunk has loaded and the registry can be
  asked honestly. Absent means this door is the door; present means the
  override has the route and this door stays shut. That read also means a
  crash that hands the route back on a new Stash does not get a second
  attempt at the same crash through the other door.
- The page override announces its own door, so exactly one info line
  names the door on either Stash.
- The warning moved out of the panel host, where under the new rule it
  could never have fired, to a route-event watcher. The case it reports
  is the one where NEITHER name is patchable, and in that case no
  component of this bundle is ever rendered, so there is nothing to
  report it from. Stash publishes `stash:location`, so the check rides on
  that plus one immediate check for a cold load. It only calls a name
  missing once `REQUIRED_COMPONENTS` are all present, which proves the
  registry has been filled; before that "missing" is "not yet" and it
  retries, and it gives up in silence rather than reporting an absence it
  cannot stand behind (6.22 rule 2).

**Measured**, studio 464, 1600x1000, dark, the write guard on, seeds
explicit, `refract.studioPageDevMount` removed from localStorage in the
prescript so no probe profile could carry it.

Switch on (`refract.ownStudioPage = "1"`, dev key `null`):

```
body.refract-owned-studio   true
.refract-sr                 1, at [27, 76.8, 1576, 418.4]
.refract-sr-host            1
#studio-page > .detail-header   display: none
#studio-page .detail-item   0
registry                    StudioPage false, StudioDetailsPanel true
console                     info  [refract-studio] owns /studios/464
                            info  [refract-studio] mounted through StudioDetailsPanel,
                                  because StudioPage is not a patch point on this Stash
                                  (needs newer than 0.31.1, stashapp/stash #6967)
errors                      0
```

No warning. Switch off (`refract.ownStudioPage = "0"`), same run shape:

```
body.refract-owned-studio   false
.refract-sr                 0
.refract-scope              1 (the theme's), body.refract-has-scope true
#studio-page > .detail-header   display: block
#studio-page .detail-item   2   (Stash's detail rows intact)
console                     no [refract-studio] line at all
errors                      0
```
