# The group lane's development plugin

Copy this folder's manifest and seed into
`C:\Users\ethork\.stash\plugins\refract-group-dev\`, then `deploy-dev.sh`
puts the built bundle beside them and asks Stash to reload plugins.

It exists so this lane never writes to
`C:\Users\ethork\.stash\plugins\refract\`, which is the theme's deploy
directory and belongs to the overseer. At release the overseer moves
`pages-group/dist/*` into the theme's own manifest, beside
`pages/dist/*`, and this plugin is deleted.

**This bundle cannot do anything on a released Stash.** `GroupPage`
becomes a patch point in upstream commit 3050d900 (2026-06-04, PR 6967),
which is on develop and in no tag; v0.31.1 is 66 commits before it. To
see the page at all you need a Stash serving a develop UI. See
`docs/briefs/owned-group/BUILD_LOG.md` for the fixture this lane built
for exactly that.
