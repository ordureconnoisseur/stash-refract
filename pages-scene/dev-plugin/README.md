# refract-scene-dev

The development plugin for the owned scene page. Copy these three files
into `C:\Users\ethork\.stash\plugins\refract-scene-dev\` (the manifest
once, the bundle and its stylesheet on every build) and reload plugins.

`deploy-dev.sh` in the parent folder does the copy, verifies both files
by hash, and calls `mutation { reloadPlugins }`.

The theme's own deploy directory, `.stash\plugins\refract`, belongs to
the overseer and is never written from this lane.
