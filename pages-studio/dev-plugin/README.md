# refract-studio-dev

The development plugin for the owned studio page lane.

Copy `refract-studio-dev.yml`, `dev-seed.js` and this lane's built
`dist/refract-studio.js` + `dist/refract-studio.css` into
`C:\Users\ethork\.stash\plugins\refract-studio-dev\`, then
`mutation { reloadPlugins }`. `deploy-dev.sh` beside this folder does all
of it.

The theme's own deploy directory (`.stash\plugins\refract`) belongs to
another lane and is never written from here.
